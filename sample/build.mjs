// Build the standalone review copy from the repo root using an esbuild CLI.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
const data = (f, type) =>
  "data:" + type + ";base64," + readFileSync(f).toString("base64");
const clips = Object.fromEntries(
  ["dice", "money", "build"].map((k) => [
    k,
    data("public/" + k + ".mp3", "audio/mpeg"),
  ]),
);
const js = execFileSync(
  process.env.ESBUILD || "esbuild",
  ["sample/demo.js", "--bundle", "--minify"],
  { encoding: "utf8" },
);
const inline =
  'window.coastImage="' +
  data("sample/coast.png", "image/png") +
  '";window.clips=' +
  JSON.stringify(clips) +
  ";" +
  js;
writeFileSync(
  process.argv[2] || "seaside.html",
  read("sample/index.html")
    .replace(
      '<link rel="stylesheet" href="bay.css" />',
      () => "<style>" + read("sample/bay.css") + "</style>",
    )
    .replace(
      '<script type="module" src="demo.js"></script>',
      () => "<script>" + inline + "</script>",
    ),
);
