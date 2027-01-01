import { ButtonComponent, MarkdownRenderChild, Modal, Notice, Setting, TextAreaComponent } from "obsidian";
import { SITE, balance, payWith, startLogin, type Login, type Wall } from "./api";
import { findLinks, oneOfEach } from "./link";
import type LinkDigestPlugin from "./main";
import { clock, type More } from "./note";
import type { Job } from "./store";

/** Opens an address in the person's own browser. */
function browse(url: string): void {
  window.open(url, "_blank");
}

/** The row of buttons at the end of a window. */
const buttons = (el: HTMLElement): Setting => new Setting(el).setClass("linkdigest-buttons");

/** The window for a link: filled from the clipboard when a link lies there, and nothing else of the clipboard is used. */
export class LinkModal extends Modal {
  constructor(private readonly plugin: LinkDigestPlugin, private readonly given = "") {
    super(plugin.app);
  }

  async onOpen(): Promise<void> {
    const w = this.plugin.words;
    this.setTitle(w.linkToNote);
    const box = new TextAreaComponent(this.contentEl).setPlaceholder(w.box);
    box.inputEl.addClass("linkdigest-box");
    box.inputEl.rows = 3;
    const hint = this.contentEl.createDiv({ cls: "linkdigest-faint", text: `${this.plugin.store.key ? "" : w.firstFree}${w.boxHint}` });
    let make: ButtonComponent | undefined;
    const links = (): string[] => oneOfEach(findLinks(box.getValue())).map((l) => l.url);
    const go = (): void => {
      const urls = links();
      if (!urls.length) {
        hint.setText(w.noLink);
        return;
      }
      this.close();
      this.plugin.makeAll(urls.map((url) => ({ ask: { url } })));
    };
    const draw = (): void => void make?.setButtonText(w.make(links().length));
    buttons(this.contentEl).addButton((b) => (make = b.setCta().setButtonText(w.make(1)).onClick(go)));
    box.onChange(draw);
    box.inputEl.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      go();
    });
    box.inputEl.focus();
    box.setValue(this.given);
    if (!this.given) {
      const copied = await navigator.clipboard.readText().catch(() => "");
      if (!box.getValue()) box.setValue(oneOfEach(findLinks(copied)).map((l) => l.url).join("\n"));
    }
    draw();
    box.inputEl.select();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** Before several links are read at once. */
export class ManyModal extends Modal {
  constructor(private readonly plugin: LinkDigestPlugin, private readonly links: number, private readonly go: () => void) {
    super(plugin.app);
  }

  onOpen(): void {
    const w = this.plugin.words;
    this.setTitle(w.many(this.links));
    this.contentEl.createEl("p", { text: w.manyHint });
    buttons(this.contentEl)
      .addButton((b) => b.setButtonText(w.cancel).onClick(() => this.close()))
      .addButton((b) => b.setCta().setButtonText(w.make(this.links)).onClick(() => {
        this.close();
        this.go();
      }));
  }

  onClose(): void {
    this.contentEl.empty();
  }
}

/** Connects an account: the person confirms in the browser, and nothing is typed or copied. */
export class ConnectModal extends Modal {
  private login: Login | null = null;
  private number!: HTMLElement;
  private state!: HTMLElement;
  private opener!: ButtonComponent;
  private copier!: ButtonComponent;
  private closed = false;

  constructor(
    private readonly plugin: LinkDigestPlugin,
    private readonly why: "text" | "used" | "many" | "bad" | "plain",
    private readonly letters: string,
    private readonly next: (() => void) | null,
    private readonly then?: Job
  ) {
    super(plugin.app);
  }

  onOpen(): void {
    const w = this.plugin.words;
    this.setTitle(w.connectTitle);
    const reason = { text: w.connectText(this.letters), used: w.connectUsed, many: w.connectMany, bad: w.connectBad, plain: w.connectPlain }[this.why];
    this.contentEl.createEl("p", { text: reason });
    const steps = this.contentEl.createEl("ol");
    for (const step of w.connectSteps) steps.createEl("li", { text: step });
    this.number = this.contentEl.createDiv({ cls: "linkdigest-number", text: "···-···" });
    buttons(this.contentEl)
      .addButton((b) => (this.copier = b.setButtonText(w.connectCopy).onClick(() => void this.copy())))
      .addButton((b) => (this.opener = b.setCta().setButtonText(w.connectOpen).onClick(() => this.go())));
    this.state = this.contentEl.createDiv({ cls: "linkdigest-faint" });
    void this.prepare();
  }

  private async prepare(note = this.plugin.words.connectSlow): Promise<void> {
    this.login = null;
    this.opener.setDisabled(true);
    this.copier.setDisabled(true);
    this.state.setText(note);
    const login = await startLogin(this.plugin.lang);
    if (this.closed) return;
    this.login = login;
    this.opener.setDisabled(false);
    this.copier.setDisabled(!login);
    this.number.setText(login?.code ?? "···-···");
    this.state.setText(login ? (note === this.plugin.words.connectSlow ? "" : note) : this.plugin.words.errors.offline);
  }

  /** From the moment the link leaves the window it is asked whether it was confirmed. */
  private wait(login: Login): void {
    this.state.setText(this.plugin.words.connectWaits);
    this.plugin.beginLogin(login, this.next, this.then);
  }

  private go(): void {
    const { login } = this;
    if (!login || Date.now() > login.until) {
      void this.prepare();
      return;
    }
    browse(login.open);
    this.wait(login);
  }

  private async copy(): Promise<void> {
    const { login } = this;
    if (!login) return;
    await navigator.clipboard.writeText(login.open);
    new Notice(this.plugin.words.copied);
    this.wait(login);
  }

  /** The page said no, or nobody confirmed in time. */
  ended(kind: "old" | "denied"): void {
    if (!this.closed) void this.prepare(kind === "old" ? this.plugin.words.connectOld : this.plugin.words.connectDenied);
  }

  onClose(): void {
    this.closed = true;
    this.contentEl.empty();
  }
}

/** Out of credits: what the link takes, the ways to pay, and the reading goes on by itself when the credits arrive. */
export class CreditsModal extends Modal {
  private timer = 0;
  private before: number | undefined;
  private closed = false;
  private state!: HTMLElement;
  private later!: HTMLElement;

  constructor(private readonly plugin: LinkDigestPlugin, private readonly wall: Wall, private readonly next: () => void) {
    super(plugin.app);
    this.before = wall.left;
  }

  onOpen(): void {
    const { wall } = this;
    const w = this.plugin.words;
    const chinese = this.plugin.lang === "zh";
    this.setTitle(w.creditsTitle);
    this.contentEl.createEl("p", { text: wall.long ? w.creditsLong : w.creditsNeed(wall.title, wall.need, wall.left) });
    const row = this.contentEl.createDiv({ cls: "linkdigest-pay" });
    const button = (text: string, url: string, first: boolean): void => {
      const b = new ButtonComponent(row).setButtonText(text).onClick(() => this.pay(url));
      if (first) b.setCta();
    };
    wall.offers.forEach((o, i) => button(w.pack(o), payWith(o, chinese ? "cny" : "usd"), i === 0));
    if (w.wechat && wall.wechat) button(w.wechat(wall.wechat), payWith(wall.wechat, "wechat"), false);
    button(w.otherWays, `${SITE}/app/billing?ref=obsidian`, !wall.offers.length);
    this.state = this.contentEl.createDiv({ cls: "linkdigest-faint", text: w.creditsHow });
    this.later = this.contentEl.createDiv({ cls: "linkdigest-later" });
    if (this.before === undefined) void this.ask().then((n) => (this.before ??= n));
  }

  private pay(url: string): void {
    const w = this.plugin.words;
    browse(url);
    this.state.setText(w.afterPaying);
    this.later.empty();
    new ButtonComponent(this.later).setButtonText(w.again).onClick(() => void this.look(true));
    this.lookLater();
  }

  private async ask(): Promise<number | undefined> {
    const n = await balance(this.plugin.store.key);
    return typeof n === "number" ? n : undefined;
  }

  private lookLater(): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.look(false), 6_000);
  }

  private async look(pressed: boolean): Promise<void> {
    const now = await this.ask();
    if (this.closed) return;
    if (now !== undefined && (this.before === undefined || now > this.before)) {
      this.plugin.left = now;
      this.close();
      new Notice(this.plugin.words.paid, 6_000);
      this.next();
      return;
    }
    if (pressed) this.state.setText(now === undefined ? this.plugin.words.errors.offline : this.plugin.words.notYet);
    this.lookLater();
  }

  onClose(): void {
    this.closed = true;
    window.clearTimeout(this.timer);
    this.contentEl.empty();
  }
}

/** The card at the end of a note that is not whole yet, drawn in place of its code block. */
export class MoreCard extends MarkdownRenderChild {
  constructor(el: HTMLElement, private readonly plugin: LinkDigestPlugin, private readonly more: More, private readonly path: string) {
    super(el);
  }

  onload(): void {
    const { more, plugin } = this;
    const w = plugin.words;
    const card = this.containerEl.createDiv({ cls: "linkdigest-card" });
    const text = card.createDiv({ cls: "linkdigest-card-text" });
    if (more.want === "text") text.createDiv({ text: w.waits(more.letters ?? "") });
    else {
      text.createDiv({ text: w.readTo(clock(more.read ?? 0), clock(more.of ?? 0)) });
      if (more.next) text.createDiv({ cls: "linkdigest-faint", text: w.then(more.next.split(" | ").join(plugin.lang === "zh" ? "；" : "; ")) });
    }
    const label = more.want === "rest" ? w.readRest(more.credits) : plugin.store.key ? w.fetchConnected : w.fetchSignIn;
    const button = new ButtonComponent(card).setCta().setButtonText(label).onClick(async () => {
      const file = plugin.app.vault.getFileByPath(this.path);
      if (!file) return;
      button.setDisabled(true);
      await plugin.finish(file);
      button.setDisabled(false);
    });
  }
}
