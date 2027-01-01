import { Editor, MarkdownView, Notice, Plugin, TFile, getLanguage, normalizePath, type MarkdownFileInfo, type Menu, type MenuItem } from "obsidian";
import { askLogin, balance, read, wallOf, type Login, type Outcome, type Trouble } from "./api";
import type { Digest } from "./digest";
import { langOf, words, type Lang, type Words } from "./i18n";
import { findLinks, oneOfEach, placeFor, shared } from "./link";
import { LANGUAGE, clock, complete, fileName, makeNote, ownAddress, readMore, unfinished, whole, type Made, type More } from "./note";
import { DEFAULTS, SettingTab, type Settings } from "./settings";
import { Store, type Job, type Waiting } from "./store";
import { ConnectModal, CreditsModal, LinkModal, ManyModal, MoreCard } from "./ui";

/** A link in a text that is to become a link to its note: what stands for it there, and where. */
interface Spot {
  url: string;
  raw: string;
  at: number;
}

/** Every link of a text with its place in the note; `from` is where the text begins there. */
function spotsIn(text: string, from: number): Spot[] {
  return findLinks(text).map((link) => {
    const piece = shared(text, link);
    return { url: link.url, raw: piece.raw, at: from + piece.at };
  });
}

interface Task extends Job {
  places?: (Spot & { file: TFile })[];
}

type Result = { file: TFile; note: string } | { trouble: Trouble } | "waits" | "gone";

const DAY_MS = 24 * 3600_000;

/** Whether an answer holds more than the unfinished note it belongs to. */
const adds = (d: Digest, more: More): boolean => !d.trial && (more.want === "text" || !d.partial || d.partial.read_seconds > (more.read ?? 0));

/** What is being read, with the time it has taken: a notice that stays until the read ends. */
class Progress {
  private readonly notice: Notice;
  private readonly began = Date.now();
  private readonly timer: number;
  private end?: number;

  constructor(plugin: Plugin, private readonly say: (time: string, minutes?: number) => string) {
    this.notice = new Notice(say("0:00"), 0);
    this.timer = window.setInterval(() => this.draw(), 1_000);
    plugin.registerInterval(this.timer);
  }

  private draw(): void {
    const minutes = this.end ? Math.round((this.end - Date.now()) / 60_000) : 0;
    this.notice.setMessage(this.say(clock((Date.now() - this.began) / 1_000), minutes > 0 ? minutes : undefined));
  }

  left(seconds?: number): void {
    this.end = seconds ? Date.now() + seconds * 1_000 : undefined;
  }

  stop(): void {
    window.clearInterval(this.timer);
    this.notice.hide();
  }
}

export default class LinkDigestPlugin extends Plugin {
  settings: Settings = { ...DEFAULTS };
  store!: Store;
  /** What the account has left, as the last answer said it. */
  left?: number;
  private gone = false;
  private readonly busy = new Set<string>();
  private waiting: Waiting | null = null;
  private waitingTimer = 0;
  private asking = false;
  private goOn: (() => void) | null = null;
  private window: ConnectModal | null = null;

  get words(): Words {
    return words(this.lang);
  }

  /** The entry a link's own menu already has, and for which link. */
  private readonly offered = new WeakMap<Menu, { item: MenuItem; url: string }>();

  get lang(): Lang {
    return this.settings.lang === "auto" ? langOf(getLanguage()) : this.settings.lang;
  }

  async onload(): Promise<void> {
    this.store = new Store(this.app);
    await this.loadSettings();
    const w = this.words;
    this.addSettingTab(new SettingTab(this));
    this.addRibbonIcon("link", w.linkToNote, () => new LinkModal(this).open());

    this.addCommand({ id: "link-to-note", name: w.linkToNote, callback: () => new LinkModal(this).open() });
    this.addCommand({
      id: "selection-to-note",
      name: w.selectionToNotes,
      editorCheckCallback: (checking, editor, context) => {
        const found = this.linksAt(editor);
        if (found.length && !checking) this.fromText(found, context.file);
        return found.length > 0;
      },
    });
    this.addCommand({
      id: "finish-note",
      name: w.finishNote,
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView);
        const open = view?.file && unfinished(view.editor.getValue());
        if (open && !checking && view.file) void this.finish(view.file);
        return !!open;
      },
    });

    this.registerEvent(this.app.workspace.on("editor-menu", (menu, editor, context) => this.editorMenu(menu, editor, context)));
    this.registerEvent(this.app.workspace.on("url-menu", (menu, url) => {
      if (!/^https?:\/\//i.test(url)) return;
      menu.addItem((item) => {
        this.offered.set(menu, { item, url });
        item.setTitle(this.words.menuOne).setIcon("link").onClick(() => void this.make({ ask: { url } }));
      });
    }));

    // The card at the end of a note that is not whole yet.
    this.registerMarkdownCodeBlockProcessor(LANGUAGE, (source, el, context) => {
      const more = readMore(source);
      if (more) context.addChild(new MoreCard(el, this, more, context.sourcePath));
      else el.createEl("pre", { text: source });
    });

    // obsidian://linkdigest?url=…: the window with that link filled in. Nothing is read before somebody presses the button.
    this.registerObsidianProtocolHandler(LANGUAGE, (data) => {
      const links = oneOfEach(findLinks(data.url));
      if (links.length) new LinkModal(this, links.map((l) => l.url).join("\n")).open();
      else void this.askNow();
    });

    this.registerDomEvent(window, "focus", () => void this.askNow());
    this.registerDomEvent(activeDocument, "visibilitychange", () => {
      if (activeDocument.visibilityState === "visible") void this.askNow();
    });
    this.app.workspace.onLayoutReady(() => void this.resume());
  }

  onunload(): void {
    this.gone = true;
    window.clearTimeout(this.waitingTimer);
  }

  private async loadSettings(): Promise<void> {
    const kept = (await this.loadData()) as (Partial<Settings> & { apiKey?: string }) | null;
    this.settings = {
      folder: typeof kept?.folder === "string" ? kept.folder : DEFAULTS.folder,
      lang: kept?.lang === "zh" || kept?.lang === "en" ? kept.lang : DEFAULTS.lang,
      openAfter: kept?.openAfter ?? DEFAULTS.openAfter,
      postTags: kept?.postTags ?? DEFAULTS.postTags,
    };
    // Version 1.0 kept the key in the vault's own settings.
    if (kept?.apiKey) {
      this.store.key = kept.apiKey.trim();
      await this.saveSettings();
    }
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  // ---- links in a note

  /** The links of the selection, or of the line the cursor is in, with their places in the whole note. */
  private linksAt(editor: Editor): Spot[] {
    const selected = editor.getSelection();
    const start = selected ? editor.getCursor("from") : { line: editor.getCursor().line, ch: 0 };
    return spotsIn(selected || editor.getLine(start.line), editor.posToOffset(start));
  }

  /** Where a link stands in the open note. Standing there more than once, no place is sure and the text stays as it is. */
  private onlyPlace(editor: Editor, url: string): Spot | undefined {
    const address = findLinks(url)[0]?.url ?? url;
    const places = spotsIn(editor.getValue(), 0).filter((spot) => spot.url === address);
    return places.length === 1 ? places[0] : undefined;
  }

  private fromText(spots: Spot[], file: TFile | null): void {
    const tasks = new Map<string, Task>();
    for (const spot of spots) {
      const task = tasks.get(spot.url) ?? { ask: { url: spot.url }, places: [] };
      if (file) task.places?.push({ ...spot, file });
      tasks.set(spot.url, task);
    }
    this.makeAll([...tasks.values()]);
  }

  private editorMenu(menu: Menu, editor: Editor, context: MarkdownView | MarkdownFileInfo): void {
    // A right click on a link asks both menus and leaves the cursor where it was: one entry, for the link that was clicked.
    const offered = this.offered.get(menu);
    if (offered) {
      const clicked = this.onlyPlace(editor, offered.url);
      if (clicked) offered.item.onClick(() => this.fromText([clicked], context.file));
      return;
    }
    const spots = this.linksAt(editor);
    if (!spots.length) return;
    const n = new Set(spots.map((p) => p.url)).size;
    const w = this.words;
    menu.addItem((item) => item.setTitle(n > 1 ? w.menuMany(n) : w.menuOne).setIcon("link").onClick(() => this.fromText(spots, context.file)));
  }

  // ---- from a link to a note

  /** Links out of the window or a text: one is read at once, several after a question, and only with an account. */
  makeAll(tasks: Task[]): void {
    if (tasks.length === 1) void this.make(tasks[0]);
    else if (tasks.length > 1) new ManyModal(this, tasks.length, () => void this.makeEach(tasks)).open();
  }

  async make(task: Task): Promise<void> {
    const show = new Progress(this, this.words.reading);
    const r = await this.one(task, show, () => void this.make(task));
    show.stop();
    if (r === "waits" || r === "gone") return;
    const w = this.words;
    if ("trouble" in r) new Notice(w.failed(w.errors[r.trouble]), 12_000);
    else {
      new Notice(r.note, 6_000);
      if (this.settings.openAfter) await this.show(r.file);
      // Read without an account: the key points are in the note, the text comes with one sign-in.
      if (!this.store.key) await this.finish(r.file);
    }
  }

  /** Brings a note to the front: the tab it is open in, else a new one. */
  private async show(file: TFile): Promise<void> {
    const { workspace } = this.app;
    const open = workspace.getLeavesOfType("markdown").find((leaf) => leaf.getViewState().state?.file === file.path);
    if (open) workspace.setActiveLeaf(open, { focus: true });
    else await workspace.getLeaf("tab").openFile(file);
  }

  private async makeEach(tasks: Task[]): Promise<void> {
    const w = this.words;
    if (!this.store.key) {
      this.connect("many", () => void this.makeEach(tasks));
      return;
    }
    let ready = 0;
    const reasons: Trouble[] = [];
    for (let i = 0; i < tasks.length; i++) {
      const show = new Progress(this, (time) => w.readingOf(i + 1, tasks.length, time));
      const r = await this.one(tasks[i], show, () => void this.makeEach(tasks.slice(i)));
      show.stop();
      if (r === "waits" || r === "gone") break;
      if ("trouble" in r) reasons.push(r.trouble);
      else ready++;
    }
    if (this.gone || !(ready + reasons.length)) return;
    const why = [...new Set(reasons)].slice(0, 2).map((code) => w.errors[code]);
    new Notice([w.manyDone(ready, reasons.length), ...why].join("\n"), 10_000);
  }

  /** One link, read and written. `again` goes on with it once the person has signed in or paid. */
  private async one(task: Task, show: Progress, again: () => void): Promise<Result> {
    const id = `${task.ask.url} ${task.into ?? ""}`;
    if (this.busy.has(id)) return "gone";
    this.busy.add(id);
    try {
      let kept = !this.store.key;
      const out: Outcome = await read(task.ask, this.store.key, {
        waits: (left) => {
          show.left(left);
          if (!kept) this.store.start(task);
          kept = true;
        },
        gone: () => this.gone,
      });
      if (this.gone) return "gone";
      this.store.end(task);
      if (out.kind === "trouble") return { trouble: out.code };
      if (out.kind === "credits") {
        new CreditsModal(this, out.wall, again).open();
        return "waits";
      }
      if (out.kind === "connect") {
        if (out.why === "bad") this.store.key = "";
        this.connect(out.why, again, task);
        return "waits";
      }
      return await this.write(out.digest, task, again);
    } finally {
      this.busy.delete(id);
    }
  }

  private async write(d: Digest, task: Task, again: () => void): Promise<Result> {
    const w = this.words;
    if (typeof d.credits_left === "number") this.left = d.credits_left;
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const made = makeNote(d, task.ask.url, task.ask, { words: w, today, postTags: this.settings.postTags });

    const part = d.partial ? w.readTo(clock(d.partial.read_seconds), clock(d.partial.duration_seconds)) : "";

    const into = task.into ? this.app.vault.getFileByPath(task.into) : null;
    if (into) {
      const open = unfinished(await this.app.vault.read(into));
      // The same part came back: the credits in hand do not reach any further.
      if (open && !adds(d, open.more)) {
        new CreditsModal(this, { ...wallOf({ ...d }), title: d.title ?? "", need: d.rest_credits, left: d.credits_left ?? this.left }, again).open();
        return "waits";
      }
      if (open && (await this.fill(into, made, today))) return { file: into, note: part || w.whole(into.basename) };
    }

    const url = ownAddress(d.source_url || task.ask.url, d.platform);
    const there = this.app.vault.getMarkdownFiles().find((f) => this.app.metadataCache.getFileCache(f)?.frontmatter?.source === url);
    let file = there ?? null;
    let note = w.already(there?.basename ?? "");
    const open = there ? unfinished(await this.app.vault.read(there)) : null;
    if (there && open && adds(d, open.more) && (await this.fill(there, made, today))) note = part || w.whole(there.basename);
    if (!file) {
      file = await this.create(fileName(d, today), whole(made));
      note = [w.done(file.basename, d.credits ?? 0, d.credits_left), part].filter(Boolean).join("\n");
    }
    for (const place of task.places ?? []) await this.link(place, file);
    return { file, note };
  }

  /** Puts what was missing into an unfinished note. */
  private fill(file: TFile, made: Made, today: string): Promise<boolean> {
    return this.change(file, (text) => complete(text, made, this.words.wholeOn(today)));
  }

  /**
   * Changes a note: in the editor when somebody has it open there (what was typed a moment ago is not in the file yet), otherwise in
   * the file. null changes nothing.
   */
  private async change(file: TFile, next: (text: string) => string | null): Promise<boolean> {
    const view = this.app.workspace.getLeavesOfType("markdown").map((leaf) => leaf.view)
      .find((v): v is MarkdownView => v instanceof MarkdownView && v.file?.path === file.path && v.getMode() === "source");
    if (view) {
      const { editor } = view;
      const old = editor.getValue();
      const text = next(old);
      if (text === null) return false;
      let from = 0;
      while (from < old.length && old[from] === text[from]) from++;
      let same = 0;
      while (same < Math.min(old.length, text.length) - from && old[old.length - 1 - same] === text[text.length - 1 - same]) same++;
      editor.replaceRange(text.slice(from, text.length - same), editor.offsetToPos(from), editor.offsetToPos(old.length - same));
      return true;
    }
    let changed = false;
    await this.app.vault.process(file, (old) => {
      const text = next(old);
      changed = text !== null;
      return text ?? old;
    });
    return changed;
  }

  private async create(name: string, text: string): Promise<TFile> {
    const { vault } = this.app;
    const folder = normalizePath(this.settings.folder.trim() || "/");
    if (folder !== "/" && !vault.getFolderByPath(folder)) await vault.createFolder(folder);
    const path = (n: number): string => normalizePath(`${folder}/${name}${n > 1 ? ` ${n}` : ""}.md`);
    let n = 1;
    while (vault.getAbstractFileByPath(path(n))) n++;
    return await vault.create(path(n), text);
  }

  /** The link in the text becomes a link to its note, wherever it stands by now. */
  private async link(place: Spot & { file: TFile }, note: TFile): Promise<void> {
    const link = this.app.fileManager.generateMarkdownLink(note, place.file.path);
    await this.change(place.file, (text) => {
      const swap = placeFor(text, place.raw, place.at, link);
      return swap && text.slice(0, swap.from) + swap.text + text.slice(swap.to);
    });
  }

  // ---- a note that is not whole yet

  async finish(file: TFile): Promise<void> {
    const open = unfinished(await this.app.vault.read(file));
    if (!open) return;
    const task: Task = { ask: open.more.ask, into: file.path };
    if (this.store.key) await this.make(task);
    else this.connect(open.more.want === "text" ? "text" : "plain", () => void this.make(task), task, open.more.letters);
  }

  // ---- signing in

  /** Opens the window that connects an account; `next` is done after it. */
  connect(why: "text" | "used" | "many" | "bad" | "plain", next?: () => void, then?: Job, letters?: string): void {
    this.window?.close();
    this.window = new ConnectModal(this, why, letters ?? "", next ?? null, then);
    this.window.open();
  }

  /** The person went to the browser: from now on it is asked whether the sign-in is confirmed, with the window open or not. */
  beginLogin(login: Login, next: (() => void) | null, then?: Job): void {
    this.goOn = next;
    this.waiting = { login, since: Date.now(), ...(then ? { then } : {}) };
    this.store.login = this.waiting;
    this.askLater();
  }

  private askLater(): void {
    window.clearTimeout(this.waitingTimer);
    if (!this.waiting || this.gone || Date.now() > this.waiting.login.until) return;
    this.waitingTimer = window.setTimeout(() => void this.askNow(), this.waiting.login.every);
  }

  async askNow(): Promise<void> {
    const waiting = this.waiting;
    if (!waiting || this.asking || this.gone) return;
    this.asking = true;
    const state = await askLogin(waiting.login).finally(() => (this.asking = false));
    if (this.waiting !== waiting || this.gone) return;
    if (state.kind === "waits") {
      if (state.slower) waiting.login.every += 5_000;
      this.askLater();
      return;
    }
    this.waiting = null;
    this.store.login = undefined;
    const next = this.goOn;
    this.goOn = null;
    if (state.kind !== "ok") {
      this.window?.ended(state.kind);
      return;
    }
    this.store.key = state.key;
    this.left = state.left;
    this.window?.close();
    new Notice(this.words.connected(state.left), 6_000);
    if (next) next();
    else if (waiting.then) void this.make(waiting.then);
  }

  /** After a start: a sign-in that was confirmed meanwhile, and reads the app was closed on. */
  private async resume(): Promise<void> {
    const login = this.store.login;
    if (login && Date.now() - login.since < DAY_MS) {
      this.waiting = login;
      await this.askNow();
    } else if (login) this.store.login = undefined;
    const reads = this.store.reads;
    for (const job of reads) {
      if (!this.store.key || Date.now() - job.since > DAY_MS) this.store.end(job);
      else {
        new Notice(this.words.resumed, 6_000);
        await this.make({ ask: job.ask, into: job.into });
      }
    }
  }

  // ---- the account

  /** What is left on the account, asked now; the key is dropped when it no longer works. */
  async refreshLeft(): Promise<number | undefined> {
    const key = this.store.key;
    if (!key) return undefined;
    const n = await balance(key);
    if (n === "bad") {
      this.store.key = "";
      this.left = undefined;
    } else if (n !== null) this.left = n;
    return this.left;
  }

  disconnect(): void {
    this.store.key = "";
    this.left = undefined;
  }
}
