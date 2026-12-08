import { App, Editor, Modal, Notice, Plugin, PluginSettingTab, Setting, TFile, normalizePath, requestUrl } from "obsidian";
import { DigestJson, buildNote, extractLink, fileNameFor, strings, Lang } from "./note";

interface LinkDigestSettings {
  apiKey: string;
  folder: string;
  lang: Lang;
  openAfter: boolean;
  includeFullMarkdown: boolean;
}

const DEFAULTS: LinkDigestSettings = {
  apiKey: "",
  folder: "LinkDigest",
  lang: "zh",
  openAfter: true,
  includeFullMarkdown: false,
};

const API = "https://linkdigest.dev/api/v1/digest";
/** How long one link may take in total (a long video can take a few minutes). */
const MAX_WAIT_MS = 6 * 60 * 1000;

export default class LinkDigestPlugin extends Plugin {
  settings: LinkDigestSettings = { ...DEFAULTS };

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new LinkDigestSettingTab(this.app, this));

    this.addRibbonIcon("link", "LinkDigest: link to note", () => new LinkModal(this.app, this).open());

    this.addCommand({
      id: "link-to-note",
      name: "Paste a link and create a note",
      callback: () => new LinkModal(this.app, this).open(),
    });

    this.addCommand({
      id: "selection-to-note",
      name: "Create a note from the selected link",
      editorCallback: (editor: Editor) => {
        const link = extractLink(editor.getSelection() || editor.getLine(editor.getCursor().line));
        if (!link) {
          new Notice(strings(this.settings.lang).noLink);
          return;
        }
        void this.digestToNote(link, editor);
      },
    });
  }

  async loadSettings() {
    this.settings = { ...DEFAULTS, ...((await this.loadData()) as Partial<LinkDigestSettings> | null) };
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  /** POST the link, collect a 202 until it is done, and return the digest JSON. */
  async fetchDigest(link: string, onWait: (s: number) => void): Promise<DigestJson> {
    const t = strings(this.settings.lang);
    if (!this.settings.apiKey.trim()) throw new Error(t.noKey);
    const headers = { Authorization: `Bearer ${this.settings.apiKey.trim()}`, "Content-Type": "application/json" };
    let res = await requestUrl({ url: API, method: "POST", headers, body: JSON.stringify({ url: link }), throw: false });
    const started = Date.now();
    while (res.status === 202) {
      if (Date.now() - started > MAX_WAIT_MS) throw new Error(t.tooSlow);
      onWait(Math.round((Date.now() - started) / 1000));
      const body = res.json as { poll_url?: string; jobId?: string };
      const poll = body.poll_url || (body.jobId ? `${API}/${encodeURIComponent(body.jobId)}` : "");
      if (!poll) throw new Error(t.failed);
      const sep = poll.includes("?") ? "&" : "?";
      res = await requestUrl({ url: `${poll}${sep}wait=20`, method: "GET", headers: { Authorization: headers.Authorization }, throw: false });
    }
    if (res.status === 200) return res.json as DigestJson;
    let detail = "";
    try {
      const j = res.json as { error?: string; buy_url?: string; starter_url?: string; signup_url?: string };
      detail = [j.error, j.starter_url || j.buy_url || j.signup_url].filter(Boolean).join(" ");
    } catch {
      detail = "";
    }
    if (res.status === 401) throw new Error(t.badKey);
    throw new Error(`${t.failed} (${res.status}) ${detail}`.trim());
  }

  async digestToNote(link: string, editor?: Editor): Promise<void> {
    const t = strings(this.settings.lang);
    const notice = new Notice(t.reading, 0);
    try {
      const d = await this.fetchDigest(link, (s) => notice.setMessage(`${t.reading} ${s}s`));
      const body = buildNote(d, link, { lang: this.settings.lang, includeFullMarkdown: this.settings.includeFullMarkdown, today: new Date().toISOString().slice(0, 10) });
      const file = await this.writeNote(fileNameFor(d, link), body);
      notice.hide();
      new Notice(`${t.done} ${file.basename}${d.credits ? ` · ${d.credits} ${t.credits}` : ` · ${t.free}`}`);
      if (editor) editor.replaceSelection(`[[${file.basename}]]`);
      if (this.settings.openAfter) await this.app.workspace.getLeaf(true).openFile(file);
    } catch (err) {
      notice.hide();
      new Notice(`LinkDigest: ${(err as Error).message}`, 12000);
    }
  }

  async writeNote(name: string, body: string): Promise<TFile> {
    const folder = normalizePath(this.settings.folder.trim() || "/");
    if (folder !== "/" && !this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
    const prefix = folder === "/" ? "" : `${folder}/`;
    let path = normalizePath(`${prefix}${name}.md`);
    for (let i = 2; this.app.vault.getAbstractFileByPath(path); i++) path = normalizePath(`${prefix}${name} ${i}.md`);
    return this.app.vault.create(path, body);
  }
}

class LinkModal extends Modal {
  constructor(app: App, private plugin: LinkDigestPlugin) {
    super(app);
  }

  async onOpen() {
    const t = strings(this.plugin.settings.lang);
    this.setTitle(t.modalTitle);
    let value = "";
    try {
      value = extractLink(await navigator.clipboard.readText()) ?? "";
    } catch {
      value = "";
    }
    const submit = () => {
      const link = extractLink(value);
      if (!link) {
        new Notice(t.noLink);
        return;
      }
      this.close();
      void this.plugin.digestToNote(link);
    };
    new Setting(this.contentEl).setName(t.linkLabel).setDesc(t.linkDesc).addText((text) => {
      text.setPlaceholder("https://v.douyin.com/…").setValue(value).onChange((v) => (value = v));
      text.inputEl.addClass("linkdigest-input");
      text.inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submit();
      });
      window.setTimeout(() => text.inputEl.focus(), 0);
    });
    new Setting(this.contentEl).addButton((b) => b.setButtonText(t.go).setCta().onClick(submit));
  }

  onClose() {
    this.contentEl.empty();
  }
}

class LinkDigestSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: LinkDigestPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const t = strings(s.lang);

    new Setting(containerEl)
      .setName(t.keyName)
      .setDesc(t.keyDesc)
      .addText((text) => {
        text.inputEl.type = "password";
        text.setPlaceholder("ld_live_…").setValue(s.apiKey).onChange(async (v) => {
          s.apiKey = v.trim();
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl).setName(t.folderName).setDesc(t.folderDesc).addText((text) =>
      text.setPlaceholder("LinkDigest").setValue(s.folder).onChange(async (v) => {
        s.folder = v;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(t.langName).addDropdown((d) =>
      d
        .addOption("zh", "中文")
        .addOption("en", "English")
        .setValue(s.lang)
        .onChange(async (v) => {
          s.lang = v === "en" ? "en" : "zh";
          await this.plugin.saveSettings();
          this.display();
        })
    );

    new Setting(containerEl).setName(t.openName).addToggle((tg) =>
      tg.setValue(s.openAfter).onChange(async (v) => {
        s.openAfter = v;
        await this.plugin.saveSettings();
      })
    );

    new Setting(containerEl).setName(t.fullName).setDesc(t.fullDesc).addToggle((tg) =>
      tg.setValue(s.includeFullMarkdown).onChange(async (v) => {
        s.includeFullMarkdown = v;
        await this.plugin.saveSettings();
      })
    );
  }
}
