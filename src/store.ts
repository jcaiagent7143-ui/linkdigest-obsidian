import { App, requireApiVersion } from "obsidian";
import type { Login } from "./api";
import type { Ask } from "./digest";

/** A read that was asked for: the link, and the unfinished note it belongs to if there is one. */
export interface Job {
  ask: Ask;
  into?: string;
}

/** A sign-in that was opened in the browser, and what is to be done after it. */
export interface Waiting {
  login: Login;
  since: number;
  then?: Job;
}

export interface Running extends Job {
  since: number;
}

interface Kept {
  key?: string;
  login?: Waiting;
  reads?: Running[];
}

const SECRET = "linkdigest-api-key";
const LOCAL = "linkdigest";

/**
 * What belongs to this device and never lies in the vault: the key (in Obsidian's secret storage, before version 1.11.4 in the
 * app's own storage), a sign-in that is under way, and reads that were not finished when the app was closed.
 */
export class Store {
  constructor(private readonly app: App) {}

  private kept(): Kept {
    const v: unknown = this.app.loadLocalStorage(LOCAL);
    return v && typeof v === "object" ? (v as Kept) : {};
  }

  private put(change: Partial<Kept>): void {
    this.app.saveLocalStorage(LOCAL, { ...this.kept(), ...change });
  }

  get key(): string {
    if (requireApiVersion("1.11.4")) return this.app.secretStorage.getSecret(SECRET) ?? "";
    return this.kept().key ?? "";
  }

  set key(key: string) {
    if (requireApiVersion("1.11.4")) this.app.secretStorage.setSecret(SECRET, key);
    else this.put({ key });
  }

  get login(): Waiting | undefined {
    return this.kept().login;
  }

  set login(login: Waiting | undefined) {
    this.put({ login });
  }

  get reads(): Running[] {
    return this.kept().reads ?? [];
  }

  start(job: Job): void {
    this.put({ reads: [...this.reads.filter((r) => r.ask.url !== job.ask.url), { ask: job.ask, into: job.into, since: Date.now() }] });
  }

  end(job: Job): void {
    if (this.reads.some((r) => r.ask.url === job.ask.url)) this.put({ reads: this.reads.filter((r) => r.ask.url !== job.ask.url) });
  }
}
