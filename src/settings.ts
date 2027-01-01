import { PluginSettingTab, Setting } from "obsidian";
import { SITE } from "./api";
import type { Lang } from "./i18n";
import type LinkDigestPlugin from "./main";

export interface Settings {
  folder: string;
  lang: "auto" | Lang;
  openAfter: boolean;
  postTags: boolean;
}

export const DEFAULTS: Settings = { folder: "LinkDigest", lang: "auto", openAfter: true, postTags: true };

export class SettingTab extends PluginSettingTab {
  constructor(private readonly plugin: LinkDigestPlugin) {
    super(plugin.app, plugin);
  }

  display(): void {
    const { containerEl, plugin } = this;
    const { settings, words: w } = plugin;
    const save = (change: Partial<Settings>): void => {
      Object.assign(settings, change);
      void plugin.saveSettings();
    };
    containerEl.empty();

    const account = new Setting(containerEl).setName(w.account);
    if (plugin.store.key) {
      account.setDesc(w.accountOn(plugin.left));
      account.addButton((b) => b.setCta().setButtonText(w.buy).onClick(() => void window.open(`${SITE}/app/billing?ref=obsidian`, "_blank")));
      account.addButton((b) => b.setButtonText(w.disconnect).onClick(() => {
        plugin.disconnect();
        this.display();
      }));
      void plugin.refreshLeft().then((left) => {
        if (plugin.store.key) account.setDesc(w.accountOn(left));
        else if (containerEl.isShown()) this.display();
      });
    } else {
      account.setDesc(w.accountOff);
      account.addButton((b) => b.setCta().setButtonText(w.connect).onClick(() => plugin.connect("plain", () => this.display())));
    }

    new Setting(containerEl).setName(w.folder).setDesc(w.folderHint).addText((text) =>
      text.setPlaceholder(DEFAULTS.folder).setValue(settings.folder).onChange((folder) => save({ folder }))
    );
    new Setting(containerEl).setName(w.open).addToggle((t) => t.setValue(settings.openAfter).onChange((openAfter) => save({ openAfter })));
    new Setting(containerEl).setName(w.postTags).addToggle((t) => t.setValue(settings.postTags).onChange((postTags) => save({ postTags })));
    new Setting(containerEl).setName(w.language).addDropdown((d) =>
      d
        .addOptions({ auto: w.auto, zh: "中文", en: "English" })
        .setValue(settings.lang)
        .onChange((lang) => {
          save({ lang: lang === "zh" || lang === "en" ? lang : "auto" });
          this.display();
        })
    );

    new Setting(containerEl).setName(w.advanced).setHeading();
    new Setting(containerEl).setName(w.key).setDesc(w.keyHint).addText((text) => {
      text.inputEl.type = "password";
      text.setPlaceholder("ld_live_…").onChange((key) => {
        if (!/^ld_live_\S{10,}$/.test(key.trim())) return;
        plugin.store.key = key.trim();
        plugin.left = undefined;
        this.display();
      });
    });
  }
}
