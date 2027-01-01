/**
 * Links inside text. The apps do not copy a link, they copy a paragraph with a link in it:
 * 「7.32 复制打开抖音，看看【…】 https://v.douyin.com/…/ …」. Pure, tested under node.
 */

const IN_TEXT = /(?:https?:\/\/|www\.)[^\s<>"'“”‘’（）()【】[\]「」『』，。！？、`|*\\]+/;
const SHORT = /\b(?:xhslink\.(?:com|cn)|r\.rednote\.com|v\.douyin\.com|vt\.tiktok\.com|vm\.tiktok\.com|youtu\.be|b23\.tv|bili2233\.cn|t\.co)\/[^\s<>"'“”（）()【】，。！？、`|*\\]+/;
const TAIL = /[.,;:!?)\]}】」』。，！？、]+$/;
/** A Bilibili video by its number alone, with ?p= for a part. */
const NUMBER = /(^|[^0-9A-Za-z/])([Bb][Vv]1[0-9A-Za-z]{9}(?:\?p=\d{1,4})?)(?![0-9A-Za-z])/;

export interface Found {
  /** As it stands in the text. */
  raw: string;
  url: string;
  at: number;
}

function address(raw: string): string | null {
  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (url.length > 2048) return null;
  try {
    const host = new URL(url).hostname;
    return host.includes(".") && !host.endsWith(".") ? url : null;
  } catch {
    return null;
  }
}

/** Every link of a text, in order, each with its place. */
export function findLinks(text: string | null | undefined): Found[] {
  if (!text) return [];
  const out: Found[] = [];
  for (const m of text.matchAll(new RegExp(`${IN_TEXT.source}|${SHORT.source}`, "g"))) {
    const raw = m[0].replace(TAIL, "");
    const url = address(raw);
    if (url) out.push({ raw, url, at: m.index ?? 0 });
  }
  if (out.length) return out;
  const number = NUMBER.exec(text);
  if (!number) return [];
  const raw = number[2];
  return [{ raw, url: `https://www.bilibili.com/video/BV${raw.slice(2)}`, at: number.index + number[1].length }];
}

/** The first of each address. */
export function oneOfEach(links: Found[]): Found[] {
  const seen = new Set<string>();
  return links.filter((l) => !seen.has(l.url) && !!seen.add(l.url));
}

/** What the apps write around a link they copy: 「复制打开抖音，看看…」, 「复制本条信息，打开【小红书】App…」. */
const COPIED = /复制打开|复制此链接|复制本条信息|复制这条信息|长按复制|打开【小红书】|打开Dou音|打开抖音搜索/;

/** What Markdown writes before a line's words: a quote, a list's dash or number, a task's box. It stays when the words are replaced. */
const LINE_MARK = /^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?(?:\[.\]\s+)?/;

/**
 * What of a text a note stands for: the link, and with it the words the app put around it. Words of one's own around a link are
 * never part of it.
 */
export function shared(text: string, link: Found): { raw: string; at: number } {
  const from = text.lastIndexOf("\n", link.at - 1) + 1;
  const end = text.indexOf("\n", link.at);
  const line = text.slice(from, end < 0 ? text.length : end);
  if (COPIED.test(line) && findLinks(line).length === 1 && !/^\s*\|/.test(line)) {
    const mark = LINE_MARK.exec(line)?.[0].length ?? 0;
    return { raw: line.slice(mark).trim(), at: from + mark };
  }
  const named = /【[^【】\n]*】\s*$/.exec(text.slice(from, link.at));
  if (named && /(?:b23\.tv|bilibili\.com)\//.test(link.raw)) return { raw: text.slice(from + named.index, link.at + link.raw.length), at: from + named.index };
  return { raw: link.raw, at: link.at };
}

export interface Swap {
  from: number;
  to: number;
  text: string;
}

/**
 * Where the link to the finished note goes in a text that may have changed while the video was read: in place of `raw`, at its
 * nearest occurrence to where it stood. The address of a Markdown link stays, and the note is named behind it. null when `raw`
 * is no longer there.
 */
export function placeFor(text: string, raw: string, at: number, link: string): Swap | null {
  let best = -1;
  for (let i = text.indexOf(raw); i >= 0; i = text.indexOf(raw, i + 1)) {
    if (best < 0 || Math.abs(i - at) < Math.abs(best - at)) best = i;
  }
  if (best < 0) return null;
  const end = best + raw.length;
  if (text[best - 1] === "(" && text[best - 2] === "]" && text[end] === ")") return { from: end + 1, to: end + 1, text: ` ${link}` };
  if (text[best - 1] === "<" && text[end] === ">") return { from: best - 1, to: end + 1, text: link };
  return { from: best, to: end, text: link };
}
