/**
 * The note a digest becomes. Pure (no Obsidian import), so it is tested under node.
 */

export type Lang = "zh" | "en";

/** The parts of the API's digest JSON the note uses (https://linkdigest.dev/openapi.json, Digest). */
export interface DigestJson {
  platform?: string;
  title?: string;
  author?: string;
  posted_at?: string;
  source_url?: string;
  duration_seconds?: number | null;
  caption?: string;
  key_points?: string[];
  transcript?: { t?: number; start?: number; end?: number; text?: string }[];
  ocr_text?: string[];
  tags?: string[];
  partial?: { read_seconds: number; duration_seconds: number } | null;
  raw_markdown?: string;
  credits?: number;
}

const URL_RE = /https?:\/\/[^\s"'<>，。！？、；：（）【】「」]+/i;
const BARE_RE = /\b(?:v\.douyin\.com|xhslink\.com|b23\.tv|vt\.tiktok\.com|vm\.tiktok\.com|youtu\.be)\/[^\s"'<>，。！？、；：（）【】「」]+/i;

/** The link inside pasted share text ("7.32 复制打开抖音，看看… https://v.douyin.com/… "). */
export function extractLink(text: string | null | undefined): string | null {
  if (!text) return null;
  const m = URL_RE.exec(text) ?? BARE_RE.exec(text);
  if (!m) return null;
  let url = m[0].replace(/[.,;:!?)\]}>'"]+$/, "");
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const u = new URL(url);
    return u.hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

const T = {
  zh: {
    points: "要点",
    transcript: "逐字稿",
    onScreen: "画面 / 图片里的文字",
    caption: "正文",
    full: "完整结果",
    partial: (a: string, b: string) => `只读了开头 ${a} / ${b}（额度内能读到的部分）。`,
    reading: "LinkDigest 正在读…",
    done: "已创建笔记：",
    credits: "积分",
    free: "已缓存，0 积分",
    noKey: "先在设置里填上 API Key（linkdigest.dev/app/keys，注册送免费积分）。",
    badKey: "API Key 无效，请在 linkdigest.dev/app/keys 重新复制。",
    noLink: "没找到链接。粘贴 App 里「分享 → 复制链接」的整段文字即可。",
    tooSlow: "读取超时，请稍后再试一次（读过的部分不会重复扣分）。",
    failed: "没读成",
    modalTitle: "链接转笔记",
    linkLabel: "链接或分享文字",
    linkDesc: "抖音 / 小红书 / B站 / TikTok / YouTube / 公众号 / 微博……",
    go: "生成笔记",
    keyName: "API Key",
    keyDesc: "在 linkdigest.dev/app/keys 创建。只保存在本地库的插件设置里。",
    folderName: "笔记文件夹",
    folderDesc: "新笔记放在这里，不存在会自动创建。",
    langName: "笔记语言（标题与提示）",
    openName: "创建后打开笔记",
    fullName: "附上完整 Markdown",
    fullDesc: "在笔记末尾附上 API 返回的完整 Markdown（较长）。",
  },
  en: {
    points: "Key points",
    transcript: "Transcript",
    onScreen: "On-screen / image text",
    caption: "Caption",
    full: "Full result",
    partial: (a: string, b: string) => `Read the opening ${a} of ${b} (what the credits covered).`,
    reading: "LinkDigest is reading…",
    done: "Note created:",
    credits: "credits",
    free: "cached, 0 credits",
    noKey: "Add your API key in the settings first (linkdigest.dev/app/keys; free credits on sign-up).",
    badKey: "That API key is not valid; copy it again from linkdigest.dev/app/keys.",
    noLink: "No link found. Paste the app's whole share text (Share → Copy link).",
    tooSlow: "That took too long; try again shortly (what was read is not charged twice).",
    failed: "Could not read it",
    modalTitle: "Link to note",
    linkLabel: "Link or share text",
    linkDesc: "Douyin / RedNote / Bilibili / TikTok / YouTube / WeChat / Weibo …",
    go: "Create note",
    keyName: "API key",
    keyDesc: "Create one at linkdigest.dev/app/keys. Stored only in this vault's plugin settings.",
    folderName: "Folder",
    folderDesc: "New notes go here; created if missing.",
    langName: "Note language (headings and messages)",
    openName: "Open the note after creating it",
    fullName: "Append the full Markdown",
    fullDesc: "Append the API's whole Markdown read at the end of the note (long).",
  },
};

export function strings(lang: Lang) {
  return T[lang] ?? T.zh;
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** A YAML scalar that survives quotes, colons and newlines. */
function yaml(v: string): string {
  return JSON.stringify(v.replace(/\s+/g, " ").trim());
}

/** A safe file name: the title, else the platform and date. */
export function fileNameFor(d: DigestJson, link: string): string {
  const base = (d.title || "").replace(/[\\/:*?"<>|#^[\]\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (base) return base;
  let host = "link";
  try {
    host = new URL(d.source_url || link).hostname.replace(/^www\./, "");
  } catch {
    host = "link";
  }
  return `${d.platform || host} ${new Date().toISOString().slice(0, 10)}`;
}

export function buildNote(d: DigestJson, link: string, opts: { lang: Lang; includeFullMarkdown: boolean; today: string }): string {
  const t = strings(opts.lang);
  const out: string[] = ["---"];
  out.push(`source: ${yaml(d.source_url || link)}`);
  if (d.platform) out.push(`platform: ${yaml(d.platform)}`);
  if (d.author) out.push(`author: ${yaml(d.author)}`);
  if (d.posted_at) out.push(`posted: ${yaml(d.posted_at)}`);
  if (d.duration_seconds) out.push(`length: ${yaml(clock(d.duration_seconds))}`);
  out.push(`read: ${yaml(opts.today)}`);
  const tags = ["linkdigest", ...(d.platform ? [d.platform] : []), ...(d.tags ?? []).slice(0, 8)]
    .map((x) => String(x).replace(/^#/, "").replace(/[\s,]+/g, "-"))
    .filter(Boolean);
  out.push(`tags: [${[...new Set(tags)].map(yaml).join(", ")}]`);
  out.push("---", "");
  out.push(`# ${d.title || fileNameFor(d, link)}`, "");
  out.push(`[${d.source_url || link}](${d.source_url || link})`, "");

  if (d.partial && d.partial.duration_seconds > 0) {
    out.push(`> [!note] ${t.partial(clock(d.partial.read_seconds), clock(d.partial.duration_seconds))}`, "");
  }

  const points = (d.key_points ?? []).map((p) => p.trim()).filter(Boolean);
  if (points.length) {
    out.push(`## ${t.points}`, "");
    for (const p of points) out.push(`- ${p}`);
    out.push("");
  }

  const caption = (d.caption ?? "").trim();
  if (caption) out.push(`## ${t.caption}`, "", caption, "");

  const lines = (d.transcript ?? []).filter((s) => (s.text ?? "").trim());
  if (lines.length) {
    out.push(`## ${t.transcript}`, "");
    for (const s of lines) {
      const at = typeof s.t === "number" ? s.t : s.start;
      out.push(typeof at === "number" ? `\`${clock(at)}\` ${s.text!.trim()}` : s.text!.trim());
    }
    out.push("");
  }

  const ocr = (d.ocr_text ?? []).map((x) => x.trim()).filter(Boolean);
  if (ocr.length) {
    out.push(`## ${t.onScreen}`, "");
    for (const x of ocr) out.push(`- ${x}`);
    out.push("");
  }

  if (opts.includeFullMarkdown && d.raw_markdown) {
    out.push(`## ${t.full}`, "", d.raw_markdown.trim(), "");
  }
  return out.join("\n");
}
