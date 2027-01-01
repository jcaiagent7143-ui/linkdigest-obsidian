import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { askLogin, balance, payWith, read, startLogin, type Listener } from "../src/api";
import { site } from "./app";

const quick = ((run: () => void) => setTimeout(run, 0)) as unknown as typeof window.setTimeout;
(globalThis as Record<string, unknown>).window = { setTimeout: quick };
const on: Listener = { waits: () => undefined, gone: () => false };
const S = "https://linkdigest.dev";
const ask = { url: "https://v.douyin.com/AbCd123/" };
const pays = {
  error_code: "insufficient_credits",
  credits_left: 2,
  credits_to_unlock: 6,
  preview: { title: "三步学会煮面" },
  payment: {
    offers: [
      { kind: "starter", credits: 50, price_usd: 1.5, price_cny: 9.9, url: `${S}/buy?starter` },
      { kind: "pack", credits: 250, price_usd: 5, price_cny: 36, url: `${S}/buy?pack` },
      { kind: "pass", credits: 500, price_cny: 65, url: `${S}/buy?pass` },
    ],
  },
};

beforeEach(() => {
  site.asked.length = 0;
  site.answers.length = 0;
});

test("a finished read comes back at once, asked with the key", async () => {
  site.answers.push({ status: 200, json: { title: "面" } });
  assert.deepEqual(await read(ask, "ld_live_x", on), { kind: "read", digest: { title: "面" } });
  assert.equal(site.asked[0].headers?.Authorization, "Bearer ld_live_x");
  assert.deepEqual(JSON.parse(site.asked[0].body ?? ""), ask);
});

test("without an account no key is sent", async () => {
  site.answers.push({ status: 200, json: {} });
  await read(ask, "", on);
  assert.equal("Authorization" in (site.asked[0].headers ?? {}), false);
});

test("a read under way is waited for, through a broken connection too", async () => {
  const left: unknown[] = [];
  site.answers.push({ status: 202, json: { poll_url: `${S}/api/v1/digest/j1`, seconds_left: 90 } }, new Error("offline"), { status: 502 }, { status: 202, json: { poll_url: `${S}/api/v1/digest/j1` } }, { status: 200, json: { title: "面" } });
  assert.equal((await read(ask, "k", { ...on, waits: (n) => left.push(n) })).kind, "read");
  assert.equal(site.asked.length, 5);
  assert.equal(site.asked[1].url, `${S}/api/v1/digest/j1?wait=20`);
  assert.equal(left[0], 90);
});

test("a read that is not known any more is asked for again", async () => {
  site.answers.push({ status: 202, json: { poll_url: `${S}/api/v1/digest/j1` } }, { status: 404, json: {} }, { status: 200, json: {} });
  assert.equal((await read(ask, "k", on)).kind, "read");
  assert.equal(site.asked[2].method, "POST");
});

test("the key goes to no other address than ours", async () => {
  site.answers.push({ status: 202, json: { poll_url: "https://example.com/j1" } }, { status: 200, json: {} });
  await read(ask, "k", on);
  assert.ok(site.asked.every((a) => a.url.startsWith(`${S}/`)));
});

test("out of credits: the bigger pack first, and only ways to pay that are ours", async () => {
  site.answers.push({ status: 402, json: pays });
  const out = await read(ask, "k", on);
  assert.ok(out.kind === "credits");
  assert.deepEqual(out.wall.offers.map((o) => [o.cny, o.credits]), [["36", 250], ["9.9", 50]]);
  assert.deepEqual([out.wall.need, out.wall.left, out.wall.title, out.wall.long], [6, 2, "三步学会煮面", false]);
  assert.equal(payWith(out.wall.offers[0], "wechat"), `${S}/buy?pack&cur=wechat`);
  const elsewhere = { payment: { offers: [{ kind: "pack", credits: 250, price_cny: 36, url: "https://example.com/buy" }] } };
  site.answers.push({ status: 402, json: elsewhere });
  const other = await read(ask, "k", on);
  assert.ok(other.kind === "credits" && other.wall.offers.length === 0);
});

test("refusals say what to do next", async () => {
  const cases: [number, Record<string, unknown>, string, unknown][] = [
    [401, { error_code: "trial_exhausted" }, "", { kind: "connect", why: "used" }],
    [429, { error_code: "trial_limit", retryAfter: 4000 }, "", { kind: "connect", why: "used" }],
    [401, { error_code: "invalid_api_key" }, "k", { kind: "connect", why: "bad" }],
    [422, { error_code: "post_gone" }, "k", { kind: "trouble", code: "post_gone" }],
    [422, { error_code: "not_served", needs: "share_link" }, "k", { kind: "trouble", code: "share_link" }],
    [503, { error_code: "platform_refused", retryAfter: 600 }, "k", { kind: "trouble", code: "platform_refused" }],
    [429, { error_code: "quota_exceeded" }, "k", { kind: "trouble", code: "quota_exceeded" }],
    [402, { error_code: "media_too_long" }, "k", { kind: "trouble", code: "media_too_long" }],
    [400, { error_code: "invalid_request" }, "k", { kind: "trouble", code: "not_a_post" }],
    [418, {}, "k", { kind: "trouble", code: "other" }],
  ];
  for (const [status, json, key, want] of cases) {
    site.answers.push({ status, json });
    assert.deepEqual(await read(ask, key, on), want, JSON.stringify(json));
  }
});

test("a broken connection is tried three times more, a busy minute waited out", async () => {
  site.answers.push(new Error("offline"), new Error("offline"), new Error("offline"), new Error("offline"));
  assert.deepEqual(await read(ask, "k", on), { kind: "trouble", code: "offline" });
  assert.equal(site.asked.length, 4);
  site.answers.push({ status: 429, json: { error_code: "rate_limited", retryAfter: 20 } }, { status: 200, json: {} });
  assert.equal((await read(ask, "k", on)).kind, "read");
});

test("signing in: the browser opens our page, and the key comes once it is confirmed there", async () => {
  site.answers.push({ status: 200, json: { device_code: "d", user_code: "123-456", verification_uri_complete: `${S}/device?code=123456`, interval: 5, expires_in: 1800 } });
  const login = await startLogin("zh");
  assert.ok(login);
  assert.equal(login.open, `${S}/device?code=123456&for=text&lang=zh`);
  site.answers.push({ status: 400, json: { error: "authorization_pending" } }, { status: 400, json: { error: "slow_down" } }, new Error("offline"), { status: 400, json: { error: "access_denied" } }, { status: 400, json: { error: "expired_token" } }, { status: 200, json: { api_key: "ld_live_y", credits_left: 5 } });
  assert.deepEqual(await askLogin(login), { kind: "waits", slower: false });
  assert.deepEqual(await askLogin(login), { kind: "waits", slower: true });
  assert.deepEqual(await askLogin(login), { kind: "waits", slower: false });
  assert.deepEqual(await askLogin(login), { kind: "denied" });
  assert.deepEqual(await askLogin(login), { kind: "old" });
  assert.deepEqual(await askLogin(login), { kind: "ok", key: "ld_live_y", left: 5 });
  site.answers.push({ status: 503, json: {} });
  assert.equal(await startLogin("zh"), null);
});

test("what is left on the account", async () => {
  site.answers.push({ status: 200, json: { remaining: 12 } }, { status: 401, json: {} }, new Error("offline"));
  assert.deepEqual([await balance("k"), await balance("k"), await balance("k")], [12, "bad", null]);
});
