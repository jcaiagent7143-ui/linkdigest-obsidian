import { requestUrl } from "obsidian";
import type { Ask, Digest } from "./digest";
import type { Offer, Words } from "./i18n";

/** The only place the plugin talks to. Set when it is built (esbuild.config.mjs), so that the tests can play the answers. */
declare const __SITE__: string;
export const SITE: string = __SITE__;
const API = `${SITE}/api/v1`;

/** What stands on a refusal for credits: what is missing and the links that open the payment in the browser. */
export interface Wall {
  title: string;
  /** What this link takes, when the answer says so. */
  need?: number;
  left?: number;
  /** The film is too long for the free credits. */
  long: boolean;
  offers: Offer[];
  /** ¥36 by WeChat Pay. */
  wechat?: Offer;
}

export type Trouble = keyof Words["errors"];

export type Outcome =
  | { kind: "read"; digest: Digest }
  /** "used": today's reading without an account is used up. "bad": the key no longer works. */
  | { kind: "connect"; why: "used" | "bad" }
  | { kind: "credits"; wall: Wall }
  | { kind: "trouble"; code: Trouble };

interface Answer {
  status: number;
  body: Record<string, unknown>;
}

/** An answer, whatever its status. A page that is not JSON gives an empty body; no connection gives status 0. */
async function call(method: "GET" | "POST", url: string, key: string, body?: unknown): Promise<Answer> {
  try {
    const r = await requestUrl({
      url,
      method,
      throw: false,
      headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    let parsed: unknown = null;
    try {
      parsed = r.json;
    } catch {
      parsed = null;
    }
    return { status: r.status, body: parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {} };
  } catch {
    return { status: 0, body: {} };
  }
}

const text = (v: unknown): string => (typeof v === "string" ? v : "");
const number = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
export const sleep = (ms: number): Promise<void> => new Promise((done) => window.setTimeout(done, ms));

/** Only an address of our own is opened or asked. */
function ours(v: unknown): string {
  const url = text(v);
  return url.startsWith(`${SITE}/`) ? url : "";
}

/** One film takes up to two hours of speech; its reading takes a few minutes. */
const PATIENCE_MS = 15 * 60_000;
const AGAIN_AT_MOST = 3;

export interface Listener {
  /** `left`: about how many seconds it still takes, when the answer says so. */
  waits: (left?: number) => void;
  /** Whether nobody wants the answer any more. */
  gone: () => boolean;
}

/** Reads a link: with a key in full, without one as a first look. */
export async function read(ask: Ask, key: string, on: Listener): Promise<Outcome> {
  const began = Date.now();
  const send = (): Promise<Answer> => call("POST", `${API}/digest`, key, ask);
  let r = await send();
  let tries = 0;
  while (!on.gone()) {
    if (r.status === 202) {
      if (Date.now() - began > PATIENCE_MS) return { kind: "trouble", code: "slow" };
      on.waits(number(r.body.seconds_left));
      const poll = ours(r.body.poll_url);
      await sleep(1_000);
      const next = poll ? await call("GET", `${poll}${poll.includes("?") ? "&" : "?"}wait=20`, key) : await send();
      // A connection that breaks for a moment (a phone that was locked) does not end a read that goes on over there.
      if (next.status === 0 || next.status >= 502) await sleep(4_000);
      // The job is not known any more: the same request again joins it or answers from what is stored.
      else r = next.status === 404 ? await send() : next;
      continue;
    }
    const wait = number(r.body.retryAfter) ?? 5;
    const passing = r.status === 0 || r.status === 500 || r.status === 502 || r.status === 504 || (r.status === 429 && wait <= 60);
    if (passing && text(r.body.error_code) !== "quota_exceeded" && tries < AGAIN_AT_MOST) {
      tries++;
      await sleep(r.status === 429 ? wait * 1_000 : tries * 2_000);
      r = await send();
      continue;
    }
    break;
  }
  return outcome(r, !!key);
}

export function outcome(r: Answer, keyed: boolean): Outcome {
  const code = text(r.body.error_code);
  if (r.status === 200) return { kind: "read", digest: r.body as Digest };
  if (r.status === 401) return { kind: "connect", why: keyed ? "bad" : "used" };
  if (!keyed && (r.status === 402 || code === "trial_limit" || code === "trial_exhausted")) return { kind: "connect", why: "used" };
  if (r.status === 402) {
    const wall = wallOf(r.body);
    // Longer than one link is ever read: no credits change that.
    return wall.long && !wall.offers.length ? { kind: "trouble", code: "media_too_long" } : { kind: "credits", wall };
  }
  if (r.status === 0) return { kind: "trouble", code: "offline" };
  if (text(r.body.needs) === "share_link") return { kind: "trouble", code: "share_link" };
  const known: Trouble[] = ["not_a_post", "post_gone", "not_served", "sign_in_required", "platform_refused", "media_too_long", "rate_limited", "quota_exceeded"];
  const same = known.find((k) => k === code);
  if (same) return { kind: "trouble", code: same };
  if (code === "placeholder_link" || r.status === 400) return { kind: "trouble", code: "not_a_post" };
  return { kind: "trouble", code: r.status === 429 ? "rate_limited" : "other" };
}

/** The ways to pay of an answer, the bigger pack first. Its links are only ever opened in the browser, never shown or kept. */
export function wallOf(body: Record<string, unknown>): Wall {
  const listed = (body.payment as { offers?: Record<string, unknown>[] } | undefined)?.offers ?? [];
  const offer = (kind: string): Offer | null => {
    const o = listed.find((x) => x?.kind === kind);
    const url = ours(o?.url);
    return o && url ? { credits: number(o.credits) ?? 0, cny: String(o.price_cny ?? ""), usd: String(o.price_usd ?? ""), url } : null;
  };
  const pack = offer("pack");
  const starter = offer("starter");
  const preview = body.preview as { title?: unknown } | undefined;
  return {
    title: text(preview?.title),
    need: number(body.credits_to_unlock),
    left: number(body.credits_left),
    long: text(body.error_code) === "media_too_long",
    offers: [pack, starter].filter((o): o is Offer => !!o && o.credits > 0),
    wechat: pack ?? undefined,
  };
}

/** The address that opens a pack with one way to pay. */
export const payWith = (o: Offer, by: "cny" | "usd" | "wechat"): string => `${o.url}&cur=${by}`;

/** How many credits the account has; null when it cannot be said now, "bad" when the key no longer works. */
export async function balance(key: string): Promise<number | "bad" | null> {
  const r = await call("GET", `${API}/usage`, key);
  if (r.status === 401) return "bad";
  return r.status === 200 ? number(r.body.remaining) ?? null : null;
}

/** A sign-in that is confirmed in the browser: nothing is typed into Obsidian. */
export interface Login {
  device: string;
  /** "123-456": the page shows the same. */
  code: string;
  open: string;
  every: number;
  until: number;
}

export async function startLogin(lang: string): Promise<Login | null> {
  const r = await call("POST", `${API}/device/code`, "", { client_name: "Obsidian" });
  const open = ours(r.body.verification_uri_complete);
  const device = text(r.body.device_code);
  if (r.status !== 200 || !open || !device) return null;
  return {
    device,
    code: text(r.body.user_code),
    open: `${open}${open.includes("?") ? "&" : "?"}for=text&lang=${lang}`,
    every: Math.max(2, number(r.body.interval) ?? 5) * 1_000,
    until: Date.now() + (number(r.body.expires_in) ?? 1_800) * 1_000,
  };
}

export type LoginState = { kind: "waits"; slower: boolean } | { kind: "ok"; key: string; left?: number } | { kind: "old" } | { kind: "denied" };

export async function askLogin(login: Login): Promise<LoginState> {
  const r = await call("POST", `${API}/device/token`, "", { device_code: login.device });
  const key = text(r.body.api_key);
  if (r.status === 200 && key) return { kind: "ok", key, left: number(r.body.credits_left) };
  const error = text(r.body.error_code) || text(r.body.error);
  if (error === "access_denied") return { kind: "denied" };
  if (error === "expired_token" || error === "invalid_grant") return { kind: "old" };
  // Not confirmed yet, or no answer just now.
  return { kind: "waits", slower: error === "slow_down" || r.status === 429 };
}
