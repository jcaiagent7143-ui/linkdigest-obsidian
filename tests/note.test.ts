import assert from "node:assert/strict";
import { test } from "node:test";
import type { Digest } from "../src/digest";
import { words } from "../src/i18n";
import { complete, fileName, literal, makeNote, ownAddress, paragraphs, readMore, unfinished, whole, type Made } from "../src/note";

const o = { words: words("zh"), today: "2027-01-01", postTags: true };
const lines = (n: number, every = 10): { t: number; text: string }[] =>
  Array.from({ length: n }, (_, i) => ({ t: i * every, text: `第${i + 1}句，先把水烧开，再放面条，最后放一点盐和葱花。` }));
const film: Digest = {
  platform: "bilibili",
  author: "小明厨房",
  title: "三步学会煮面",
  caption: "三步学会煮面 #美食 #面条",
  source_url: "https://www.bilibili.com/video/BV1xx411c7mD/?share_source=copy&p=2",
  posted_at: "2026-12-30T10:00:00Z",
  duration_seconds: 300,
  stats: { likes: 1200 },
  tags: ["美食", "#面条 做法", "2027"],
  key_points: ["水开了再放面", "- 盐最后放", "葱花可以不放"],
  key_point_support: [
    { point_index: 0, t: 20, verified: true },
    { point_index: 1, t: 30, verified: false },
  ],
  transcript: lines(30),
  outline: [
    { start: 0, end: 100, title: "准备", summary: ["要准备的东西。"] },
    { start: 100, end: 300, title: "下锅", summary: [] },
  ],
} as unknown as Digest;
const ask = { url: "https://b23.tv/AbCd123" };
const made = (d: Digest): Made => makeNote(d, ask.url, ask, o);

test("a whole video: properties, points with their second, the transcript under its chapters", () => {
  const note = whole(made(film));
  assert.match(note, /^---\nsource: "https:\/\/www\.bilibili\.com\/video\/BV1xx411c7mD\/\?p=2"\nplatform: "bilibili"\nauthor: "小明厨房"\nposted: 2026-12-30\nlength: "5:00"\nlikes: 1200\nread: 2027-01-01\ntags:\n  - linkdigest\n  - 美食\n  - 面条-做法\n---\n/);
  assert.match(note, /\n- 水开了再放面（\[0:20\]\(https:\/\/www\.bilibili\.com\/video\/BV1xx411c7mD\/\?p=2&t=20\)）\n  - 盐最后放\n- 葱花可以不放\n/);
  assert.match(note, /\n### 0:00 准备\n\n> 要准备的东西。\n\n\[0:00\]/);
  assert.match(note, /\n### 1:40 下锅\n\n\[1:40\]/);
  assert.equal(note.includes("简介"), false, "the caption says nothing beyond the title");
  assert.equal(note.includes("```"), false, "nothing is missing");
  for (let i = 1; i <= 30; i++) assert.ok(note.includes(`第${i}句，`), `line ${i}`);
});

test("only links that can open at a second get one", () => {
  const note = whole(made({ ...film, platform: "douyin", source_url: "https://www.douyin.com/video/7300000000000000000?previous_page=app" }));
  assert.match(note, /source: "https:\/\/www\.douyin\.com\/video\/7300000000000000000"/);
  assert.match(note, /- 水开了再放面（0:20）/);
});

test("the post's own address", () => {
  assert.equal(ownAddress("https://youtu.be/abcdefghijk?si=xyz", "youtube"), "https://www.youtube.com/watch?v=abcdefghijk");
  assert.equal(ownAddress("https://www.youtube.com/shorts/abcdefghijk?feature=share", "youtube"), "https://www.youtube.com/watch?v=abcdefghijk");
  assert.equal(ownAddress("https://www.xiaohongshu.com/explore/1?xsec_token=a", "xiaohongshu"), "https://www.xiaohongshu.com/explore/1?xsec_token=a");
  assert.equal(ownAddress("no link", "youtube"), "no link");
});

test("somebody else's words stay words", () => {
  assert.equal(literal("# 不是标题"), "\\# 不是标题");
  assert.equal(literal("#标签 和 C# 和 #1"), "\\#标签 和 C# 和 \\#1");
  assert.equal(literal("1. 一\n- 二\n> 三\n---"), "1\\. 一\n\\- 二\n\\> 三\n\\---");
  assert.equal(literal("[[笔记]] <b> %%藏%% ==亮== ~~划~~ `码`"), "\\[\\[笔记]] \\<b> %\\%藏%\\% =\\=亮=\\= ~\\~划~\\~ \\`码\\`");
  assert.equal(literal("snake_case https://a.com/b_c*d"), "snake\\_case https://a.com/b_c*d");
});

test("speech becomes paragraphs, each with the second it begins", () => {
  const p = paragraphs(lines(30));
  assert.ok(p.length > 2 && p.every((x) => x.text.length < 500));
  assert.equal(p[1].t % 10, 0);
  assert.equal(paragraphs([{ t: 0, text: "Hello" }, { t: 2, text: "world." }, { t: 4, text: " " }])[0].text, "Hello world.");
  assert.equal(paragraphs([{ t: 0, text: "你好，" }, { t: 2, text: "世界" }])[0].text, "你好，世界");
});

test("file names", () => {
  assert.equal(fileName({ title: "面？三步/学会: 煮面 #美食 [一]" } as Digest, "2027-01-01"), "面？三步／学会： 煮面 美食 一");
  assert.equal(fileName({ title: "How to: cook/noodles?" } as Digest, "2027-01-01"), "How to - cook-noodles");
  assert.equal(fileName({ title: "..." , author: "小明", platform: "douyin" } as Digest, "2027-01-01"), "小明 douyin 2027-01-01");
  assert.ok(new TextEncoder().encode(fileName({ title: "面".repeat(300) } as Digest, "2027-01-01")).length <= 200);
  assert.equal(fileName({ caption: "只有正文的一条 #美食\n第二行" } as Digest, "2027-01-01"), "只有正文的一条");
});

test("a picture post: its text and the words in the pictures", () => {
  const note = whole(made({ platform: "xiaohongshu", title: "煮面", caption: "煮面\n水开了再放，面条更筋道 #美食[话题]#", ocr_text: ["第一步", "- 烧水"], key_points: [], transcript: [] } as unknown as Digest));
  assert.match(note, /## 正文\n\n煮面\n水开了再放，面条更筋道\n\n## 图片里的字\n\n第一步\n\\- 烧水\n$/);
});

test("a creator's page: a list of links", () => {
  const posts = [{ url: "https://www.bilibili.com/video/BV1xx411c7mD", title: "煮面 [1]", likes: 12000, seconds: 65, posted_at: "2026-12-30" }];
  assert.match(whole(made({ platform: "bilibili", title: "小明厨房", creator_posts: { posts } } as unknown as Digest)), /## 作品\n\n- \[煮面 1\]\(https:\/\/www\.bilibili\.com\/video\/BV1xx411c7mD\)（1:05, 12,000 赞, 2026-12-30）\n$/);
});

const look: Digest = { ...film, transcript: undefined, trial: true, full_text: { what_zh: "逐字稿约 1,234 字", then: { body: { url: "https://b23.tv/AbCd123", partial_ok: true, max_credits: 4 } } } } as unknown as Digest;
const part: Digest = { ...film, partial: { read_seconds: 300, duration_seconds: 1200, next_chapters: [{ t: 400, title: "装盘" }] } } as unknown as Digest;

test("a first look knows how to fetch its text", () => {
  const open = unfinished(whole(made(look)));
  assert.ok(open);
  assert.deepEqual([open.more.want, open.more.letters, open.more.ask], ["text", "1,234", { url: "https://b23.tv/AbCd123", partial_ok: true, max_credits: 4 }]);
});

test("the text takes the place of the first look, and what stands around it stays", () => {
  const first = `${whole(made(look))}\n我的想法：周末试试。\n`.replace("tags:\n", "tags:\n  - 我的标签\n");
  const next = complete(first, made(film), o.words.wholeOn(o.today));
  assert.ok(next);
  assert.ok(next.includes("  - 我的标签\n") && next.endsWith("\n我的想法：周末试试。\n"));
  assert.equal(next.split("## 要点").length, 2, "the points are there once");
  assert.ok(next.includes("## 逐字稿") && !next.includes("```"));
  assert.equal(complete(next, made(film), ""), null, "nothing is missing any more");
});

test("words written into the note are kept, and the text follows them", () => {
  const first = whole(made(look)).replace("- 葱花可以不放", "- 葱花可以不放，但我喜欢");
  const next = complete(first.replace(/\n/g, "\r\n"), made(film), o.words.wholeOn(o.today));
  assert.ok(next);
  assert.ok(next.includes("但我喜欢"));
  assert.ok(next.indexOf("但我喜欢") < next.indexOf("## 全文（2027-01-01）") && next.indexOf("## 全文") < next.indexOf("## 逐字稿"));
  assert.ok(!next.includes("```"));
});

test("a film read in part says how far, and is read on", () => {
  const note = whole(made(part));
  const open = unfinished(note);
  assert.ok(open);
  assert.deepEqual([open.more.want, open.more.read, open.more.of, open.more.next, open.more.ask], ["rest", 300, 1200, "6:40 装盘", { url: ask.url }]);
  const next = complete(note, made({ ...film, duration_seconds: 1200, transcript: lines(120) } as Digest), "");
  assert.ok(next && next.includes("第120句") && !next.includes("```"));
});

test("a block that is not ours is left alone", () => {
  assert.equal(readMore("want: text\nask: {\"url\":\"file:///etc\"}"), null);
  assert.equal(readMore("want: text\nask: nothing"), null);
  assert.equal(readMore("want: all\nask: {\"url\":\"https://b23.tv/a\"}"), null);
  assert.equal(complete("```js\nwant: text\n```\n", made(film), ""), null);
});

test("both languages say everything", () => {
  const [zh, en] = [words("zh"), words("en")];
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort());
  assert.deepEqual(Object.keys(zh.errors).sort(), Object.keys(en.errors).sort());
  assert.ok(!/\p{Script=Han}/u.test(whole(makeNote({ ...look, title: "Noodles", author: "Ming", tags: [], caption: "", key_points: ["Salt"], outline: [], key_point_support: [] } as unknown as Digest, ask.url, ask, { ...o, words: en }))));
});
