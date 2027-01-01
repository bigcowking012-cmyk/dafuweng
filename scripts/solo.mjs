// Run from the repo root. Use the same modules and media as the server.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const read = (path) => readFileSync("public/" + path, "utf8");
function embed(names, ext, mime) {
  return Object.fromEntries(
    names.map((name) => [
      name,
      "data:" +
        mime +
        ";base64," +
        readFileSync("public/" + name + "." + ext).toString("base64"),
    ]),
  );
}
const media = {
  bayAudio: embed(
    ["bay", "build", "dice", "hammer", "item", "money"],
    "mp3",
    "audio/mpeg",
  ),
  seaside: {
    ...embed(["coast", "districts"], "png", "image/png"),
    ...embed(["commerce"], "webp", "image/webp"),
  },
};
const bundle = execFileSync(
  process.env.ESBUILD || "esbuild",
  ["public/app.js", "--bundle", "--minify"],
  { encoding: "utf8" },
);
const atlas = embed(
  ["events", "stories", "dining", "checkin"],
  "webp",
  "image/webp",
);
const css = read("style.css") + "\n" + read("touch.css");
assert(
  Object.keys(atlas).every((name) => css.includes(name + ".webp")),
  "Update notification atlas path",
);
const style = '<link rel="stylesheet" href="style.css" />';
const script = '<script type="module" src="app.js"></script>';
const html = read("index.html").replace(
  '<link rel="stylesheet" href="touch.css" />',
  "",
);
assert(
  html.includes(style) && html.includes(script),
  "Update offline entry points",
);
writeFileSync(
  process.argv[2] || "solo.html",
  html
    .replace(
      style,
      () =>
        "<style>" +
        css
          .replaceAll("events.webp", atlas.events)
          .replaceAll("dining.webp", atlas.dining)
          .replaceAll("checkin.webp", atlas.checkin)
          .replaceAll("stories.webp", atlas.stories) +
        "</style>",
    )
    .replace(
      script,
      () =>
        "<script>Object.assign(window," +
        JSON.stringify(media) +
        ");" +
        bundle +
        "</script>",
    ),
);
