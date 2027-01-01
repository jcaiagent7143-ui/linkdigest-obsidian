import type { Ask, Digest } from "./digest";
import type { Words } from "./i18n";
import { plain, slideText, type Shown } from "./screen";

/** The note a read becomes. Pure (no Obsidian import), tested under node. */

export interface NoteOptions {
  words: Words;
  /** "2027-01-01": the day it was read. */
  today: string;
  /** Whether the post's own hashtags become tags. */
  postTags: boolean;
}

export interface Made {
  /** The properties at the top. */
  head: string;
  body: string;
  /** What is still missing, as the code block the plugin shows as a card; "" for a whole note. */
  more: string;
}

/** What the card at the end of an unfinished note knows. */
export interface More {
  /** "text": the text is stored and waits for a sign-in. "rest": only a first part was read. */
  want: "text" | "rest";
  ask: Ask;
  letters?: string;
  read?: number;
  of?: number;
  credits?: number;
  next?: string;
}

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

/** The post's own address, without what an app adds to it when somebody shares it. Other platforms' links stay as they are. */
export function ownAddress(link: string, platform?: string): string {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return link;
  }
  if (platform === "bilibili") {
    const id = /\bBV[0-9A-Za-z]{10}\b/.exec(link)?.[0];
    const part = /^[1-9]\d{0,3}$/.exec(url.searchParams.get("p") ?? "")?.[0];
    return id ? `https://www.bilibili.com/video/${id}/${part && part !== "1" ? `?p=${part}` : ""}` : link;
  }
  if (platform === "youtube") {
    const id = url.searchParams.get("v") ?? /^\/(?:shorts\/|live\/|embed\/)?([\w-]{11})\/?$/.exec(url.pathname)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube.com/watch?v=${id}` : link;
  }
  if (platform === "douyin" && /^\/(?:video|note)\/\d+\/?$/.test(url.pathname)) return `${url.origin}${url.pathname}`;
  return link;
}

/** A second of the video: a link to it where the platform's links can say so. */
function moment(url: string, t: number): string {
  if (!/^https:\/\/www\.(?:bilibili\.com\/video\/BV|youtube\.com\/watch\?v=)/.test(url)) return clock(t);
  return `[${clock(t)}](${url}${url.includes("?") ? "&" : "?"}t=${Math.max(0, Math.floor(t))})`;
}

const ADDRESS = /(https?:\/\/[^\s<>"']+)/g;

/**
 * Somebody else's words inside a Markdown note: what would turn into a heading, a tag, a list, a link to a note, a comment or HTML
 * stays the plain character it is. Web addresses are left alone.
 */
export function literal(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      line
        .split(ADDRESS)
        .map((part, i) =>
          i % 2
            ? part
            : part
                .replace(/[\\`*_<]/g, "\\$&")
                .replace(/\[\[/g, "\\[\\[")
                .replace(/%%/g, "%\\%")
                .replace(/==/g, "=\\=")
                .replace(/~~/g, "~\\~")
                .replace(/#(?=[\p{L}\p{N}])/gu, "\\#")
        )
        .join("")
        .replace(/^(\s*)([-+]|#{1,6}|\d{1,9}[.)])(?=\s|$)/, (_, space: string, mark: string) => `${space}${mark.slice(0, -1)}\\${mark.slice(-1)}`)
        .replace(/^(\s*)(>|-{3,}$|={3,}$)/, "$1\\$2")
    )
    .join("\n");
}

const PARAGRAPH = 220;

/** Spoken lines put together to paragraphs: closed at the end of a sentence once long enough, and anywhere at twice that. */
export function paragraphs(lines: { t: number; text: string }[]): { t: number; text: string }[] {
  const out: { t: number; text: string }[] = [];
  let open: { t: number; text: string } | null = null;
  for (const line of lines) {
    const said = line.text.replace(/\s+/g, " ").trim();
    if (!said) continue;
    if (!open) open = { t: line.t, text: said };
    else open.text += `${/[\p{Script=Latin}\p{N},.!?;:'")]$/u.test(open.text) || /^[\p{Script=Latin}]/u.test(said) ? " " : ""}${said}`;
    const n = open.text.length;
    if ((n >= PARAGRAPH && /[。！？!?.…」”"]$/.test(open.text)) || n >= PARAGRAPH * 2) {
      out.push(open);
      open = null;
    }
  }
  if (open) out.push(open);
  return out;
}

/** What Obsidian takes as a tag: letters, figures, "_", "-", "/", and not figures alone. */
function tag(s: string): string {
  const t = s.replace(/^#/, "").replace(/[^\p{L}\p{N}_/-]+/gu, "-").replace(/^[-/]+|[-/]+$/g, "");
  return /[^\d]/.test(t) ? t : "";
}

const quoted = (s: string): string => JSON.stringify(s.replace(/\s+/g, " ").trim());
const DAY = /^\d{4}-\d{2}-\d{2}/;

/** A file name from a title: nothing a file system or a link to a note cannot take, and not too long for either. */
export function fileName(d: Digest, today: string): string {
  const caption = Array.from((d.caption ?? "").replace(/#\S+/g, "").trim().split("\n")[0] ?? "").slice(0, 40).join("");
  const title = (d.title || caption || "").trim();
  const chinese = /\p{Script=Han}/u.test(title);
  const swap: Record<string, string> = chinese
    ? { ":": "：", "?": "？", "/": "／", "\\": "＼", "*": "＊", '"': "”", "<": "《", ">": "》", "|": "｜" }
    : { ":": " -", "/": "-", "\\": "-", "|": "-", '"': "'" };
  let name = title
    .replace(/[:?/\\*"<>|]/g, (c) => swap[c] ?? " ")
    // eslint-disable-next-line no-control-regex -- a control character in a title is not part of a file name
    .replace(/[#^[\]\u0000-\u001f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  name = Array.from(name).slice(0, 80).join("");
  const bytes = new TextEncoder();
  while (bytes.encode(name).length > 200) name = Array.from(name).slice(0, -1).join("");
  name = name.replace(/^[.\s]+|[.\s]+$/g, "");
  return name || [d.author?.replace(/[:?/\\*"<>|#^[\]]+/g, " ").trim(), d.platform ?? "link", today].filter(Boolean).join(" ");
}

interface Section {
  start: number;
  title: string;
  summary: string[];
}

/** The chapters of what was read: the outline where there is one, else the chapters marked on the video. None for fewer than two. */
function sections(d: Digest): Section[] {
  const until = d.partial?.read_seconds ?? d.duration_seconds ?? Infinity;
  const heads: Section[] = d.outline?.length
    ? d.outline.map((o) => ({ start: o.start, title: o.title, summary: o.summary ?? [] }))
    : (d.chapters ?? []).map((c) => ({ start: c.t, title: c.title, summary: c.summary ? [c.summary] : [] }));
  const inside = heads.filter((h) => h.title?.trim() && h.start < until).map((h) => ({ ...h, summary: h.summary.filter((s) => plain(s)) }));
  return inside.length < 2 ? [] : inside;
}

/** The post's own words, when they say more than its title and hashtags do. The row of hashtags at their end is left out. */
function caption(d: Digest): string {
  const text = (d.caption ?? "").replace(/(?:\s*#[^\s#]+#?)+\s*$/, "").trim();
  const beyond = plain(text.replace(/#\S+/g, "")).replace(plain((d.title ?? "").replace(/#\S+/g, "")), "");
  return beyond.length >= 4 ? text : "";
}

/** A point that belongs to the one above it comes with a dash or a dot of its own. */
const UNDER = /^(?:-\s+|[•·]\s*)/;

/** A callout that is closed until somebody opens it. */
const folded = (title: string, lines: string[]): string => [`> [!note]- ${title}`, ...lines.map((l) => `> ${l}`.trimEnd())].join("\n");

const count = (n: number): string => n.toLocaleString("en-US");

export function makeNote(d: Digest, link: string, ask: Ask, o: NoteOptions): Made {
  const w = o.words;
  const url = ownAddress(d.source_url || link, d.platform);
  const at = (t: number): string => moment(url, t);

  const facts: [string, string | undefined][] = [
    ["source", quoted(url)],
    ["platform", d.platform && quoted(d.platform)],
    ["author", d.author && quoted(d.author)],
    ["posted", d.posted_at && (DAY.exec(d.posted_at)?.[0] ?? quoted(d.posted_at))],
    ["length", d.duration_seconds ? quoted(clock(d.duration_seconds)) : undefined],
    ["likes", typeof d.stats?.likes === "number" ? String(d.stats.likes) : undefined],
    ["read", o.today],
  ];
  const tags = [...new Set(["linkdigest", ...(o.postTags ? (d.tags ?? []).slice(0, 8) : [])].map((t) => tag(String(t))).filter(Boolean))];
  const head = ["---", ...facts.flatMap(([name, value]) => (value ? [`${name}: ${value}`] : [])), "tags:", ...tags.map((t) => `  - ${t}`), "---", ""].join("\n");

  const blocks: string[] = [];
  const points = (d.key_points ?? []).map((text, i) => ({ text: text.trim(), i })).filter((p) => p.text);
  if (points.length) {
    const found = new Map<number, number>();
    for (const k of d.key_point_support ?? []) if (k.verified && typeof k.t === "number" && !found.has(k.point_index)) found.set(k.point_index, k.t);
    blocks.push(`## ${w.points}`, points.map((p) => {
      const t = found.get(p.i);
      return `${UNDER.test(p.text) ? "  " : ""}- ${literal(p.text.replace(UNDER, "").replace(/\s+/g, " "))}${t === undefined ? "" : w.aside(at(t))}`;
    }).join("\n"));
  }

  const speech = (d.transcript ?? []).map((s) => ({ t: Number(s.t) || 0, text: String(s.text ?? "") })).filter((s) => s.text.trim());
  const own = caption(d);
  if (speech.length) {
    if (own) blocks.push(folded(w.about, literal(own).split("\n")));
    blocks.push(`## ${w.transcript}`);
    const shown = slideText(d);
    const spoken = (from: number, to: number): string[] =>
      paragraphs(speech.filter((s) => s.t >= from && s.t < to)).map((p) => `${at(p.t)} ${literal(p.text)}`);
    const slides = (rows: Shown[]): string[] =>
      rows.length ? [folded(w.screen, rows.flatMap((r) => r.lines.map((l, i) => `${i ? "  " : `- ${at(r.t)} `}${literal(l)}`)))] : [];
    const parts = sections(d);
    if (!parts.length) blocks.push(...spoken(-Infinity, Infinity), ...slides(shown));
    parts.forEach((s, i) => {
      const from = i === 0 ? -Infinity : s.start;
      const to = parts[i + 1]?.start ?? Infinity;
      blocks.push(`### ${clock(s.start)} ${literal(s.title.trim())}`);
      if (s.summary.length) blocks.push(s.summary.map((line) => `> ${literal(line.trim())}`).join("\n"));
      blocks.push(...spoken(from, to), ...slides(shown.filter((r) => r.t >= from && r.t < to)));
    });
  } else {
    const pictures = (d.ocr_text ?? []).map((l) => l.trim()).filter(Boolean);
    if (own) blocks.push(`## ${w.text}`, literal(own));
    if (pictures.length) blocks.push(`## ${w.pictures}`, pictures.map((l) => literal(l)).join("\n"));
  }

  const posts = d.creator_posts?.posts ?? [];
  if (posts.length) {
    blocks.push(`## ${w.posts}`, posts.map((p) => {
      const about = [
        p.seconds ? clock(p.seconds) : "",
        typeof p.likes === "number" ? w.likes(count(p.likes)) : typeof p.views === "number" ? w.views(count(p.views)) : "",
        p.posted_at ?? "",
      ].filter(Boolean);
      const name = p.title.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
      return `- [${literal(name) || p.url}](${p.url})${about.length ? w.aside(about.join(", ")) : ""}`;
    }).join("\n"));
  }

  const body = blocks.length ? `${blocks.join("\n\n")}\n\n` : "";
  return { head, body, more: moreOf(d, ask, body) };
}

/** What is missing from a note, if anything. */
function moreOf(d: Digest, ask: Ask, body: string): string {
  if (d.trial) {
    const letters = /约 ([\d,]+) 字/.exec(d.full_text?.what_zh ?? "")?.[1] ?? "";
    return block({ want: "text", ask: d.full_text?.then?.body ?? ask, letters }, body);
  }
  const p = d.partial;
  if (!p || !(p.duration_seconds > p.read_seconds)) return "";
  const next = (p.next_chapters ?? []).slice(0, 4).map((c) => `${clock(c.t)} ${c.title.replace(/\s+/g, " ").trim()}`).join(" | ");
  return block({ want: "rest", ask: { url: ask.url }, read: p.read_seconds, of: p.duration_seconds, credits: d.rest_credits, next }, body);
}

/** A short sum of a text, to see later whether somebody has written in it. */
export function sum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

export const LANGUAGE = "linkdigest";

function block(m: More, body: string): string {
  const rows: [string, string | number | undefined][] = [
    ["want", m.want],
    ["ask", JSON.stringify(m.ask)],
    ["letters", m.letters],
    ["read", m.read],
    ["of", m.of],
    ["credits", m.credits],
    ["next", m.next],
    ["check", `${sum(body)} ${body.length}`],
  ];
  return ["```" + LANGUAGE, ...rows.flatMap(([k, v]) => (v === undefined || v === "" ? [] : [`${k}: ${v}`])), "```", ""].join("\n");
}

/** The rows of such a block; null when it is not one of ours. */
export function readMore(source: string): (More & { check?: { sum: string; length: number } }) | null {
  const rows = new Map(source.split("\n").flatMap((l): [string, string][] => {
    const m = /^(\w+): (.*)$/.exec(l.trim());
    return m ? [[m[1], m[2]]] : [];
  }));
  const want = rows.get("want");
  let ask: Ask;
  try {
    ask = JSON.parse(rows.get("ask") ?? "") as Ask;
  } catch {
    return null;
  }
  if ((want !== "text" && want !== "rest") || typeof ask?.url !== "string" || !/^https?:\/\//i.test(ask.url)) return null;
  const number = (name: string): number | undefined => (rows.has(name) && Number.isFinite(Number(rows.get(name))) ? Number(rows.get(name)) : undefined);
  const check = /^([0-9a-f]{8}) (\d+)$/.exec(rows.get("check") ?? "");
  return {
    want,
    ask,
    letters: rows.get("letters"),
    read: number("read"),
    of: number("of"),
    credits: number("credits"),
    next: rows.get("next"),
    check: check ? { sum: check[1], length: Number(check[2]) } : undefined,
  };
}

const FENCE = new RegExp("^```" + LANGUAGE + "[ \\t]*\\n([\\s\\S]*?)\\n```[ \\t]*(?:\\n|$)", "m");

/** The unfinished block of a note, with its place. */
export function unfinished(text: string): { more: More; from: number; to: number; check?: { sum: string; length: number } } | null {
  const m = FENCE.exec(text);
  const more = m && readMore(m[1]);
  return m && more ? { more, from: m.index, to: m.index + m[0].length, check: more.check } : null;
}

export const whole = (m: Made): string => `${m.head}\n${m.body}${m.more}`.replace(/\n+$/, "\n");

/**
 * The note with what was missing. Our own text in it is replaced by the new one as long as nobody has written in it; otherwise it
 * stays as it is and the new text follows under a heading. null when the note has no unfinished block any more.
 */
export function complete(given: string, made: Made, heading: string): string | null {
  const text = given.replace(/\r\n/g, "\n");
  const open = unfinished(text);
  if (!open) return null;
  const after = text.slice(open.to);
  const start = open.check ? open.from - open.check.length : -1;
  const untouched = start >= 0 && open.check !== undefined && sum(text.slice(start, open.from)) === open.check.sum;
  const before = untouched ? text.slice(0, start) : `${text.slice(0, open.from)}## ${heading}\n\n`;
  const out = `${before}${made.body}${made.more}${after}`;
  return after ? out : out.replace(/\n+$/, "\n");
}
