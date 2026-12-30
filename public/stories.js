import { base, list } from "./story-data.js";
import { mapleStories } from "./maple.js";
import { cityFor } from "./city.js";
import { choose } from "./deck.js";
const fill = (s, fields) => s.replace(/\{(.+?)\}/g, (_, k) => fields[k] ?? "");
function keep(p, card) {
  (p.journal ??= []).unshift(card);
  p.journal.length = Math.min(p.journal.length, 32);
}
const free = (p, day) => !p.serial && !(p.seriesEnd >= day - 3);
export function tell(g, p, event, info) {
  const day = g.round,
    key = event.id,
    seen = (p.readStories ??= []);
  const other = info.partner;
  const rent = p.rents?.findLast((r) => r.day === p.lastTrip?.day);
  const mutual = p.rents?.find(
    (r) =>
      r.day < day &&
      r.day >= day - 2 &&
      g.players[r.id].rents?.some(
        (x) => x.id === p.id && x.day >= day - 2 && x.day < day,
      ),
  );
  const real = {
    E04: p.wonLot?.day === day - 1,
    E05: rent,
    E06: mutual,
    E07: p.lastTrip?.store,
    E08: p.lastTrip?.one,
    E09: p.controlled && p.route.length > 0,
    E10: p.lastFate === info.site,
    E11: p.reward?.day === day && p.reward.pos === info.site,
    E12: p.checkout?.day >= day - 3,
  };
  p.lastFate = info.site;
  const localStory =
    g.mapId === "maple" && mapleStories.find((s) => s.key === key);
  const all = localStory
    ? [
        localStory.next && !free(p, day)
          ? { ...localStory, next: null }
          : localStory,
      ]
    : [
        { ...base[key], id: key },
        ...list.filter(
          (x) =>
            x.key === key &&
            (!x.id.startsWith("E") ||
              Number(x.id.slice(1)) <= 3 ||
              real[x.id]) &&
            (!x.next ||
              (free(p, day) &&
                (x.id !== "S13" || (other && free(other, day))))),
        ),
      ];
  const unread = all.filter((x) => !seen.includes(x.id));
  const pool = unread.length ? unread : all;
  const memory = unread.filter((x) => real[x.id]),
    series = pool.filter((x) => x.next),
    single = pool.filter((x) => !x.next);
  const options = memory.length
    ? memory
    : series.length && (!single.length || Math.random() < 0.4)
      ? series
      : single;
  const local = options.filter((x) =>
    x.id.startsWith("ABCD"[cityFor(g).tiles[info.site]?.d] ?? "-"),
  );
  const s = choose(local.length ? local : options);
  const fields = {
    人数: g.players.length,
    街坊: other?.name,
    另一位业主: other?.name,
    地名: p.wonLot?.name,
    酒店名: p.checkout?.name,
    住宅名: info.siteName,
    楼名: info.siteName,
    街名: info.streetName,
    房东: g.players[(s.id === "E06" ? mutual : rent)?.id]?.name,
  };
  function open(q, friend) {
    const read = (q.readStories ??= []);
    if (!unread.length)
      q.readStories = read.filter((x) => !all.some((y) => y.id === x));
    if (!q.readStories.includes(s.id)) q.readStories.push(s.id);
    const title = fill(s.title, fields),
      body = event.blocked
        ? "护身盾替你挡了一下。你不用住院，保险公司也不会赔款。"
        : event.protectedLot
          ? "维修费由保险公司承担，楼还是原来的等级。"
          : fill(s.body, { ...fields, 街坊: friend?.name });
    const card = {
      trigger: p.id,
      key: event.key + "/" + s.id,
      day,
      title,
      body,
      id: key,
      tier: event.tier,
      tone: event.tone,
      blocked: event.blocked,
      covered: event.covered,
      protectedLot: event.protectedLot,
      story: s.id,
      part: s.next ? 1 : 0,
      result: q === p ? event.result : info.partnerResult,
      items: q === p ? event.items : info.partnerItem ? [info.partnerItem] : [],
      basis: q === p ? event.basis : undefined,
    };
    if (s.next)
      q.serial = {
        id: s.id,
        day,
        step: 0,
        fields,
        title,
        stock: info.stock,
        street: info.street,
        flag: false,
        opening: body,
      };
    keep(q, card);
    return card;
  }
  if (s.id === "S13" && other) open(other, p);
  return open(p, other);
}
export function letters(g, p, ending = false) {
  const story = p.serial;
  if (!story) return;
  const s = (story.id.startsWith("F_") ? mapleStories : list).find(
    (x) => x.id === story.id,
  );
  while (story.step < s.next.length) {
    const next = s.next[story.step];
    if (!ending && g.round < story.day + next.day) break;
    const part = ++story.step + 1;
    const body = next.other && !story.flag ? next.other : next.body;
    const extra =
      s.id === "S05" && part === 2 && p.readStories.includes("C01")
        ? "原来老船长让你留的座，是给它的。"
        : "";
    const card = {
      key: "story/" + story.day + "/" + s.id + "/" + part,
      day: g.round,
      title: s.title + " · " + next.title,
      body: fill(body, story.fields) + extra,
      part,
      story: s.id,
      id: s.key,
      tone: 2,
      previous: story.opening,
    };
    keep(p, card);
    story.opening = card.body;
    if (story.step === s.next.length) {
      p.seriesEnd = g.round;
      delete p.serial;
    }
  }
}
