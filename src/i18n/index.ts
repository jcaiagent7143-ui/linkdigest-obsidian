import { en } from "./en";
import { zh } from "./zh";

export type Lang = "zh" | "en";

export interface Offer {
  credits: number;
  cny: string;
  usd: string;
  url: string;
}

export interface Words {
  points: string;
  transcript: string;
  text: string;
  about: string;
  pictures: string;
  screen: string;
  posts: string;
  aside: (s: string) => string;
  likes: (n: string) => string;
  views: (n: string) => string;
  wholeOn: (day: string) => string;
  waits: (letters: string) => string;
  fetchConnected: string;
  fetchSignIn: string;
  readTo: (a: string, b: string) => string;
  then: (titles: string) => string;
  readRest: (credits?: number) => string;
  linkToNote: string;
  selectionToNotes: string;
  finishNote: string;
  menuOne: string;
  menuMany: (n: number) => string;
  box: string;
  boxHint: string;
  firstFree: string;
  make: (n: number) => string;
  noLink: string;
  many: (n: number) => string;
  manyHint: string;
  cancel: string;
  reading: (time: string, minutes?: number) => string;
  readingOf: (i: number, n: number, time: string) => string;
  done: (name: string, used: number, left?: number) => string;
  whole: (name: string) => string;
  already: (name: string) => string;
  manyDone: (n: number, failed: number) => string;
  resumed: string;
  connectTitle: string;
  connectText: (letters: string) => string;
  connectUsed: string;
  connectMany: string;
  connectBad: string;
  connectPlain: string;
  connectSteps: string[];
  connectOpen: string;
  connectCopy: string;
  copied: string;
  connectWaits: string;
  connectSlow: string;
  connectOld: string;
  connectDenied: string;
  connected: (left?: number) => string;
  creditsTitle: string;
  creditsNeed: (title: string, need?: number, left?: number) => string;
  creditsLong: string;
  creditsHow: string;
  pack: (o: Offer) => string;
  /** WeChat Pay is offered in Chinese only. */
  wechat: ((o: Offer) => string) | null;
  otherWays: string;
  afterPaying: string;
  again: string;
  notYet: string;
  paid: string;
  failed: (why: string) => string;
  errors: Record<
    | "offline" | "slow" | "not_a_post" | "post_gone" | "share_link" | "not_served" | "sign_in_required" | "platform_refused"
    | "media_too_long" | "rate_limited" | "quota_exceeded" | "other",
    string
  >;
  account: string;
  accountOff: string;
  accountOn: (left?: number) => string;
  connect: string;
  buy: string;
  disconnect: string;
  folder: string;
  folderHint: string;
  language: string;
  auto: string;
  open: string;
  postTags: string;
  advanced: string;
  key: string;
  keyHint: string;
}

const ALL: Record<Lang, Words> = { zh, en };

export const words = (lang: Lang): Words => ALL[lang];

/** The app's language, as Obsidian names it: "zh" and "zh-TW" are Chinese, everything else is English here. */
export const langOf = (app: string): Lang => (/^zh/i.test(app) ? "zh" : "en");
