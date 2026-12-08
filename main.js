/* LinkDigest for Obsidian — built from src/ with esbuild. https://linkdigest.dev */
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => LinkDigestPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian = require("obsidian");

// src/note.ts
var URL_RE = /https?:\/\/[^\s"'<>，。！？、；：（）【】「」]+/i;
var BARE_RE = /\b(?:v\.douyin\.com|xhslink\.com|b23\.tv|vt\.tiktok\.com|vm\.tiktok\.com|youtu\.be)\/[^\s"'<>，。！？、；：（）【】「」]+/i;
function extractLink(text) {
  var _a;
  if (!text) return null;
  const m = (_a = URL_RE.exec(text)) != null ? _a : BARE_RE.exec(text);
  if (!m) return null;
  let url = m[0].replace(/[.,;:!?)\]}>'"]+$/, "");
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const u = new URL(url);
    return u.hostname.includes(".") ? url : null;
  } catch (e) {
    return null;
  }
}
var T = {
  zh: {
    points: "\u8981\u70B9",
    transcript: "\u9010\u5B57\u7A3F",
    onScreen: "\u753B\u9762 / \u56FE\u7247\u91CC\u7684\u6587\u5B57",
    caption: "\u6B63\u6587",
    full: "\u5B8C\u6574\u7ED3\u679C",
    partial: (a, b) => `\u53EA\u8BFB\u4E86\u5F00\u5934 ${a} / ${b}\uFF08\u989D\u5EA6\u5185\u80FD\u8BFB\u5230\u7684\u90E8\u5206\uFF09\u3002`,
    reading: "LinkDigest \u6B63\u5728\u8BFB\u2026",
    done: "\u5DF2\u521B\u5EFA\u7B14\u8BB0\uFF1A",
    credits: "\u79EF\u5206",
    free: "\u5DF2\u7F13\u5B58\uFF0C0 \u79EF\u5206",
    noKey: "\u5148\u5728\u8BBE\u7F6E\u91CC\u586B\u4E0A API Key\uFF08linkdigest.dev/app/keys\uFF0C\u6CE8\u518C\u9001\u514D\u8D39\u79EF\u5206\uFF09\u3002",
    badKey: "API Key \u65E0\u6548\uFF0C\u8BF7\u5728 linkdigest.dev/app/keys \u91CD\u65B0\u590D\u5236\u3002",
    noLink: "\u6CA1\u627E\u5230\u94FE\u63A5\u3002\u7C98\u8D34 App \u91CC\u300C\u5206\u4EAB \u2192 \u590D\u5236\u94FE\u63A5\u300D\u7684\u6574\u6BB5\u6587\u5B57\u5373\u53EF\u3002",
    tooSlow: "\u8BFB\u53D6\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u4E00\u6B21\uFF08\u8BFB\u8FC7\u7684\u90E8\u5206\u4E0D\u4F1A\u91CD\u590D\u6263\u5206\uFF09\u3002",
    failed: "\u6CA1\u8BFB\u6210",
    modalTitle: "\u94FE\u63A5\u8F6C\u7B14\u8BB0",
    linkLabel: "\u94FE\u63A5\u6216\u5206\u4EAB\u6587\u5B57",
    linkDesc: "\u6296\u97F3 / \u5C0F\u7EA2\u4E66 / B\u7AD9 / TikTok / YouTube / \u516C\u4F17\u53F7 / \u5FAE\u535A\u2026\u2026",
    go: "\u751F\u6210\u7B14\u8BB0",
    keyName: "API Key",
    keyDesc: "\u5728 linkdigest.dev/app/keys \u521B\u5EFA\u3002\u53EA\u4FDD\u5B58\u5728\u672C\u5730\u5E93\u7684\u63D2\u4EF6\u8BBE\u7F6E\u91CC\u3002",
    folderName: "\u7B14\u8BB0\u6587\u4EF6\u5939",
    folderDesc: "\u65B0\u7B14\u8BB0\u653E\u5728\u8FD9\u91CC\uFF0C\u4E0D\u5B58\u5728\u4F1A\u81EA\u52A8\u521B\u5EFA\u3002",
    langName: "\u7B14\u8BB0\u8BED\u8A00\uFF08\u6807\u9898\u4E0E\u63D0\u793A\uFF09",
    openName: "\u521B\u5EFA\u540E\u6253\u5F00\u7B14\u8BB0",
    fullName: "\u9644\u4E0A\u5B8C\u6574 Markdown",
    fullDesc: "\u5728\u7B14\u8BB0\u672B\u5C3E\u9644\u4E0A API \u8FD4\u56DE\u7684\u5B8C\u6574 Markdown\uFF08\u8F83\u957F\uFF09\u3002"
  },
  en: {
    points: "Key points",
    transcript: "Transcript",
    onScreen: "On-screen / image text",
    caption: "Caption",
    full: "Full result",
    partial: (a, b) => `Read the opening ${a} of ${b} (what the credits covered).`,
    reading: "LinkDigest is reading\u2026",
    done: "Note created:",
    credits: "credits",
    free: "cached, 0 credits",
    noKey: "Add your API key in the settings first (linkdigest.dev/app/keys; free credits on sign-up).",
    badKey: "That API key is not valid; copy it again from linkdigest.dev/app/keys.",
    noLink: "No link found. Paste the app's whole share text (Share \u2192 Copy link).",
    tooSlow: "That took too long; try again shortly (what was read is not charged twice).",
    failed: "Could not read it",
    modalTitle: "Link to note",
    linkLabel: "Link or share text",
    linkDesc: "Douyin / RedNote / Bilibili / TikTok / YouTube / WeChat / Weibo \u2026",
    go: "Create note",
    keyName: "API key",
    keyDesc: "Create one at linkdigest.dev/app/keys. Stored only in this vault's plugin settings.",
    folderName: "Folder",
    folderDesc: "New notes go here; created if missing.",
    langName: "Note language (headings and messages)",
    openName: "Open the note after creating it",
    fullName: "Append the full Markdown",
    fullDesc: "Append the API's whole Markdown read at the end of the note (long)."
  }
};
function strings(lang) {
  var _a;
  return (_a = T[lang]) != null ? _a : T.zh;
}
function clock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor(s % 3600 / 60)).padStart(h ? 2 : 1, "0");
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
function yaml(v) {
  return JSON.stringify(v.replace(/\s+/g, " ").trim());
}
function fileNameFor(d, link) {
  const base = (d.title || "").replace(/[\\/:*?"<>|#^[\]\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (base) return base;
  let host = "link";
  try {
    host = new URL(d.source_url || link).hostname.replace(/^www\./, "");
  } catch (e) {
    host = "link";
  }
  return `${d.platform || host} ${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}`;
}
function buildNote(d, link, opts) {
  var _a, _b, _c, _d, _e;
  const t = strings(opts.lang);
  const out = ["---"];
  out.push(`source: ${yaml(d.source_url || link)}`);
  if (d.platform) out.push(`platform: ${yaml(d.platform)}`);
  if (d.author) out.push(`author: ${yaml(d.author)}`);
  if (d.posted_at) out.push(`posted: ${yaml(d.posted_at)}`);
  if (d.duration_seconds) out.push(`length: ${yaml(clock(d.duration_seconds))}`);
  out.push(`read: ${yaml(opts.today)}`);
  const tags = ["linkdigest", ...d.platform ? [d.platform] : [], ...((_a = d.tags) != null ? _a : []).slice(0, 8)].map((x) => String(x).replace(/^#/, "").replace(/[\s,]+/g, "-")).filter(Boolean);
  out.push(`tags: [${[...new Set(tags)].map(yaml).join(", ")}]`);
  out.push("---", "");
  out.push(`# ${d.title || fileNameFor(d, link)}`, "");
  out.push(`[${d.source_url || link}](${d.source_url || link})`, "");
  if (d.partial && d.partial.duration_seconds > 0) {
    out.push(`> [!note] ${t.partial(clock(d.partial.read_seconds), clock(d.partial.duration_seconds))}`, "");
  }
  const points = ((_b = d.key_points) != null ? _b : []).map((p) => p.trim()).filter(Boolean);
  if (points.length) {
    out.push(`## ${t.points}`, "");
    for (const p of points) out.push(`- ${p}`);
    out.push("");
  }
  const caption = ((_c = d.caption) != null ? _c : "").trim();
  if (caption) out.push(`## ${t.caption}`, "", caption, "");
  const lines = ((_d = d.transcript) != null ? _d : []).filter((s) => {
    var _a2;
    return ((_a2 = s.text) != null ? _a2 : "").trim();
  });
  if (lines.length) {
    out.push(`## ${t.transcript}`, "");
    for (const s of lines) {
      const at = typeof s.t === "number" ? s.t : s.start;
      out.push(typeof at === "number" ? `\`${clock(at)}\` ${s.text.trim()}` : s.text.trim());
    }
    out.push("");
  }
  const ocr = ((_e = d.ocr_text) != null ? _e : []).map((x) => x.trim()).filter(Boolean);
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

// src/main.ts
var DEFAULTS = {
  apiKey: "",
  folder: "LinkDigest",
  lang: "zh",
  openAfter: true,
  includeFullMarkdown: false
};
var API = "https://linkdigest.dev/api/v1/digest";
var MAX_WAIT_MS = 6 * 60 * 1e3;
var LinkDigestPlugin = class extends import_obsidian.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULTS };
  }
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new LinkDigestSettingTab(this.app, this));
    this.addRibbonIcon("link", "LinkDigest: link to note", () => new LinkModal(this.app, this).open());
    this.addCommand({
      id: "link-to-note",
      name: "Paste a link and create a note",
      callback: () => new LinkModal(this.app, this).open()
    });
    this.addCommand({
      id: "selection-to-note",
      name: "Create a note from the selected link",
      editorCallback: (editor) => {
        const link = extractLink(editor.getSelection() || editor.getLine(editor.getCursor().line));
        if (!link) {
          new import_obsidian.Notice(strings(this.settings.lang).noLink);
          return;
        }
        void this.digestToNote(link, editor);
      }
    });
  }
  async loadSettings() {
    this.settings = { ...DEFAULTS, ...await this.loadData() };
  }
  async saveSettings() {
    await this.saveData(this.settings);
  }
  /** POST the link, collect a 202 until it is done, and return the digest JSON. */
  async fetchDigest(link, onWait) {
    const t = strings(this.settings.lang);
    if (!this.settings.apiKey.trim()) throw new Error(t.noKey);
    const headers = { Authorization: `Bearer ${this.settings.apiKey.trim()}`, "Content-Type": "application/json" };
    let res = await (0, import_obsidian.requestUrl)({ url: API, method: "POST", headers, body: JSON.stringify({ url: link }), throw: false });
    const started = Date.now();
    while (res.status === 202) {
      if (Date.now() - started > MAX_WAIT_MS) throw new Error(t.tooSlow);
      onWait(Math.round((Date.now() - started) / 1e3));
      const body = res.json;
      const poll = body.poll_url || (body.jobId ? `${API}/${encodeURIComponent(body.jobId)}` : "");
      if (!poll) throw new Error(t.failed);
      const sep = poll.includes("?") ? "&" : "?";
      res = await (0, import_obsidian.requestUrl)({ url: `${poll}${sep}wait=20`, method: "GET", headers: { Authorization: headers.Authorization }, throw: false });
    }
    if (res.status === 200) return res.json;
    let detail = "";
    try {
      const j = res.json;
      detail = [j.error, j.starter_url || j.buy_url || j.signup_url].filter(Boolean).join(" ");
    } catch (e) {
      detail = "";
    }
    if (res.status === 401) throw new Error(t.badKey);
    throw new Error(`${t.failed} (${res.status}) ${detail}`.trim());
  }
  async digestToNote(link, editor) {
    const t = strings(this.settings.lang);
    const notice = new import_obsidian.Notice(t.reading, 0);
    try {
      const d = await this.fetchDigest(link, (s) => notice.setMessage(`${t.reading} ${s}s`));
      const body = buildNote(d, link, { lang: this.settings.lang, includeFullMarkdown: this.settings.includeFullMarkdown, today: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) });
      const file = await this.writeNote(fileNameFor(d, link), body);
      notice.hide();
      new import_obsidian.Notice(`${t.done} ${file.basename}${d.credits ? ` \xB7 ${d.credits} ${t.credits}` : ` \xB7 ${t.free}`}`);
      if (editor) editor.replaceSelection(`[[${file.basename}]]`);
      if (this.settings.openAfter) await this.app.workspace.getLeaf(true).openFile(file);
    } catch (err) {
      notice.hide();
      new import_obsidian.Notice(`LinkDigest: ${err.message}`, 12e3);
    }
  }
  async writeNote(name, body) {
    const folder = (0, import_obsidian.normalizePath)(this.settings.folder.trim() || "/");
    if (folder !== "/" && !this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
    const prefix = folder === "/" ? "" : `${folder}/`;
    let path = (0, import_obsidian.normalizePath)(`${prefix}${name}.md`);
    for (let i = 2; this.app.vault.getAbstractFileByPath(path); i++) path = (0, import_obsidian.normalizePath)(`${prefix}${name} ${i}.md`);
    return this.app.vault.create(path, body);
  }
};
var LinkModal = class extends import_obsidian.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  async onOpen() {
    var _a;
    const t = strings(this.plugin.settings.lang);
    this.setTitle(t.modalTitle);
    let value = "";
    try {
      value = (_a = extractLink(await navigator.clipboard.readText())) != null ? _a : "";
    } catch (e) {
      value = "";
    }
    const submit = () => {
      const link = extractLink(value);
      if (!link) {
        new import_obsidian.Notice(t.noLink);
        return;
      }
      this.close();
      void this.plugin.digestToNote(link);
    };
    new import_obsidian.Setting(this.contentEl).setName(t.linkLabel).setDesc(t.linkDesc).addText((text) => {
      text.setPlaceholder("https://v.douyin.com/\u2026").setValue(value).onChange((v) => value = v);
      text.inputEl.addClass("linkdigest-input");
      text.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submit();
      });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });
    new import_obsidian.Setting(this.contentEl).addButton((b) => b.setButtonText(t.go).setCta().onClick(submit));
  }
  onClose() {
    this.contentEl.empty();
  }
};
var LinkDigestSettingTab = class extends import_obsidian.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const t = strings(s.lang);
    new import_obsidian.Setting(containerEl).setName(t.keyName).setDesc(t.keyDesc).addText((text) => {
      text.inputEl.type = "password";
      text.setPlaceholder("ld_live_\u2026").setValue(s.apiKey).onChange(async (v) => {
        s.apiKey = v.trim();
        await this.plugin.saveSettings();
      });
    });
    new import_obsidian.Setting(containerEl).setName(t.folderName).setDesc(t.folderDesc).addText(
      (text) => text.setPlaceholder("LinkDigest").setValue(s.folder).onChange(async (v) => {
        s.folder = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName(t.langName).addDropdown(
      (d) => d.addOption("zh", "\u4E2D\u6587").addOption("en", "English").setValue(s.lang).onChange(async (v) => {
        s.lang = v === "en" ? "en" : "zh";
        await this.plugin.saveSettings();
        this.display();
      })
    );
    new import_obsidian.Setting(containerEl).setName(t.openName).addToggle(
      (tg) => tg.setValue(s.openAfter).onChange(async (v) => {
        s.openAfter = v;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian.Setting(containerEl).setName(t.fullName).setDesc(t.fullDesc).addToggle(
      (tg) => tg.setValue(s.includeFullMarkdown).onChange(async (v) => {
        s.includeFullMarkdown = v;
        await this.plugin.saveSettings();
      })
    );
  }
};
