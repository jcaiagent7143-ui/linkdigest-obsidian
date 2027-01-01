import type { Digest } from "./digest";

/**
 * The words that stood on the picture of a video and are worth keeping: each row once, where it first stood, without a channel's
 * name that stands there all along and without printed subtitles (and their translation), which repeat what is said. Pure.
 */

export interface Shown {
  t: number;
  lines: string[];
}

/** What is compared of two lines: letters and digits only, in one case. */
export const plain = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Codes of the letters of a text; a figure's code is negative where figures have to be the same. */
function codes(text: string, exactNumbers: boolean): Int32Array {
  return Int32Array.from(Array.from(text), (c) => (exactNumbers && /\p{N}/u.test(c) ? -(c.codePointAt(0) ?? 0) : c.codePointAt(0) ?? 0));
}

/**
 * Whether a line stands somewhere in `text` with at most `1 - share` of its letters changed, put in or left out. With
 * `exactNumbers` a line whose figures differ is another line. Only places that can still come out near enough are followed.
 */
export function nearIn(text: string, exactNumbers = false): (line: string, share: number) => boolean {
  let inText: Int32Array | null = null;
  return (line, share) => {
    if (!line) return false;
    if (text.includes(line)) return true;
    const a = codes(line, exactNumbers);
    const m = a.length;
    let k = 0;
    while (1 - (k + 1) / m >= share) k++;
    if (!k) return false;
    const far = k + 1;
    const cost = (code: number): number => (code < 0 ? far : 1);
    const changes = new Int32Array(m + 1);
    let last = 0;
    for (let i = 1; i <= m; i++) {
      changes[i] = Math.min(far, changes[i - 1] + cost(a[i - 1]));
      if (changes[i] <= k) last = i;
    }
    if (!inText) inText = codes(text, exactNumbers);
    for (const c of inText) {
      let aslant = 0;
      let above = 0;
      let i = 1;
      for (; i <= last + 1 && i <= m; i++) {
        const mine = a[i - 1];
        const now = Math.min(aslant + (mine === c ? 0 : Math.max(cost(mine), cost(c))), changes[i] + cost(c), above + cost(mine));
        aslant = changes[i];
        changes[i] = above = Math.min(far, now);
      }
      for (; i <= m && above <= k; i++) changes[i] = above = Math.min(far, above + cost(a[i - 1]));
      last = i - 1;
      while (last && changes[last] > k) last--;
      if (last === m) return true;
    }
    return false;
  };
}

/** Seconds around a picture in which its subtitle is looked for. */
const AROUND = 25;
/** A line this near to what is being said is its subtitle. */
const SPOKEN = 0.7;
/** A row this near to one that is written down is that row. */
const SAME_ROW = 0.85;
/** Subtitles stand in the last rows of a picture. */
const FOOT = 3;
/** A video whose pictures carry a subtitle this often prints them. */
const SUBTITLED = 0.4;
/** Fewer new letters than this on a picture are a corner, not a slide. */
const SLIDE_LETTERS = 6;
/** A row longer than this is a page of a document: its beginning says which. */
const ROW_LETTERS = 160;

const EAST = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** The share of a text's letters that are Chinese, Japanese or Korean; null when it has no letters. */
function eastern(s: string): number | null {
  const letters = Array.from(s.replace(/[^\p{L}]+/gu, ""));
  return letters.length ? letters.filter((c) => EAST.test(c)).length / letters.length : null;
}

/** The rows at the foot that may give the speech in another language. */
function otherLanguageRows(lines: string[], speech: number): number[] {
  return lines.flatMap((line, i) => {
    const share = i >= lines.length - 2 ? eastern(line) : null;
    const n = plain(line).length;
    if (share === null || n < 4) return [];
    const other = speech < 0.2 ? share >= 0.6 && n <= 40 : speech > 0.6 && share <= 0.1 && n <= 80 && line.split(/\s+/).length > 2;
    return other ? [i] : [];
  });
}

/** The rows at the foot that say what is being said, as places in `rows`; a subtitle broken in two counts with both. */
function subtitleRows(rows: string[], heard: string): number[] {
  const out = new Set<number>();
  const near = nearIn(heard);
  const spoken = (s: string): boolean => s.length >= 4 && near(s, SPOKEN);
  for (let i = Math.max(0, rows.length - FOOT); i < rows.length; i++) {
    if (spoken(rows[i])) out.add(i);
    if (i > 0 && rows[i - 1].length >= 4 && rows[i].length < 6 && spoken(rows[i - 1] + rows[i])) out.add(i - 1).add(i);
  }
  return [...out];
}

export function slideText(d: Pick<Digest, "on_screen" | "on_screen_persistent" | "transcript">): Shown[] {
  const said = d.transcript ?? [];
  const speech = eastern(said.map((s) => s.text).join(""));
  const pictures = (d.on_screen ?? []).map(({ t, text }) => {
    const lines = String(text).split(/\s+\/\s+|\n/).map((l) => l.trim()).filter((l) => plain(l));
    const heard = plain(said.filter((s) => s.t >= t - AROUND && s.t <= t + AROUND).map((s) => s.text).join(""));
    const subtitle = heard ? subtitleRows(lines.map(plain), heard) : [];
    return { t, lines, heard, subtitle, other: heard && speech !== null ? otherLanguageRows(lines, speech) : [] };
  });
  type Picture = (typeof pictures)[number];
  const during = pictures.filter((p) => p.heard);
  const often = (does: (p: Picture) => boolean): boolean => during.length > 0 && during.filter(does).length >= during.length * SUBTITLED;
  const subtitled = often((p) => p.subtitle.length > 0);
  const abroad = speech !== null && speech < 0.2;
  const translated = often((p) => p.other.some((i) => abroad || p.subtitle.some((j) => Math.abs(j - i) === 1)));
  const side = pictures.reduce((n, p) => n + p.other.filter((i) => p.subtitle.includes(i + 1)).length - p.other.filter((i) => p.subtitle.includes(i - 1)).length, 0) > 0 ? 1 : -1;
  const subtitles = ({ lines, subtitle, other }: Picture): Set<number> => {
    const rows = new Set(subtitled ? subtitle : []);
    for (const i of translated ? other : []) {
      rows.add(i);
      if (!abroad && plain(lines[i + side] ?? "").length <= 40) rows.add(i + side);
    }
    return rows;
  };
  const always = (d.on_screen_persistent ?? []).map((s) => plain(String(s))).filter(Boolean);
  const seen = new Set(always);
  let before = always.join("\n");
  let written = nearIn(before, true);
  const out: Shown[] = [];
  for (const picture of pictures) {
    const skip = subtitles(picture);
    const fresh = picture.lines.filter((l, i) => {
      const p = plain(l);
      if (skip.has(i) || seen.has(p)) return false;
      seen.add(p);
      return !(p.length >= 6 && written(p.slice(0, ROW_LETTERS), SAME_ROW));
    });
    if (plain(fresh.join("")).length < SLIDE_LETTERS) continue;
    before = `${before}\n${fresh.map(plain).join("\n")}`.slice(-4000);
    written = nearIn(before, true);
    out.push({ t: picture.t, lines: fresh.map((l) => (Array.from(l).length > ROW_LETTERS ? `${Array.from(l).slice(0, ROW_LETTERS).join("")}…` : l)) });
  }
  return out;
}
