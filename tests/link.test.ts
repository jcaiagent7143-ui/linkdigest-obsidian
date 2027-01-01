import assert from "node:assert/strict";
import { test } from "node:test";
import { findLinks, oneOfEach, placeFor, shared } from "../src/link";

const urls = (text: string): string[] => findLinks(text).map((l) => l.url);

test("the link is found in what the apps copy", () => {
  assert.deepEqual(urls("7.32 复制打开抖音，看看【小明的作品】三步学会煮面 https://v.douyin.com/AbCd123/ 04/18 w@F.uS"), ["https://v.douyin.com/AbCd123/"]);
  assert.deepEqual(urls("一碗好面 http://xhslink.com/o/Ab12Cd34 复制本条信息，打开【小红书】App查看精彩内容！"), ["http://xhslink.com/o/Ab12Cd34"]);
  assert.deepEqual(urls("【三步学会煮面】 https://b23.tv/AbCd123"), ["https://b23.tv/AbCd123"]);
  assert.deepEqual(urls("看这个 xhslink.com/o/Ab12Cd34。"), ["https://xhslink.com/o/Ab12Cd34"]);
  assert.deepEqual(urls("youtu.be/abcdefghijk, and www.youtube.com/watch?v=abcdefghijk."), ["https://youtu.be/abcdefghijk", "https://www.youtube.com/watch?v=abcdefghijk"]);
});

test("Markdown around a link is not part of it", () => {
  for (const text of ["**https://b23.tv/AbCd123**", "`https://b23.tv/AbCd123`", "[面](https://b23.tv/AbCd123)", "<https://b23.tv/AbCd123>", "|https://b23.tv/AbCd123|", "- https://b23.tv/AbCd123"])
    assert.deepEqual(urls(text), ["https://b23.tv/AbCd123"], text);
});

test("a Bilibili number alone is a link, and not beside one", () => {
  assert.deepEqual(urls("BV1xx411c7mD"), ["https://www.bilibili.com/video/BV1xx411c7mD"]);
  assert.deepEqual(urls("看 bv1xx411c7mD?p=3 这一集"), ["https://www.bilibili.com/video/BV1xx411c7mD?p=3"]);
  assert.deepEqual(urls("https://www.bilibili.com/video/BV1xx411c7mD"), ["https://www.bilibili.com/video/BV1xx411c7mD"]);
  assert.deepEqual(urls("没有链接"), []);
  assert.deepEqual(urls(""), []);
});

test("the same address once", () => {
  assert.equal(oneOfEach(findLinks("https://b23.tv/a https://b23.tv/b https://b23.tv/a")).length, 2);
});

test("the words of an app go with its link, one's own words stay", () => {
  const app = "要看：\n7.32 复制打开抖音，看看【小明】煮面 https://v.douyin.com/AbCd123/ 04/18 w@F.uS\n写给自己";
  assert.deepEqual(shared(app, findLinks(app)[0]), { raw: "7.32 复制打开抖音，看看【小明】煮面 https://v.douyin.com/AbCd123/ 04/18 w@F.uS", at: 4 });
  const own = "- 周末看 https://v.douyin.com/AbCd123/ 记得做笔记";
  assert.equal(shared(own, findLinks(own)[0]).raw, "https://v.douyin.com/AbCd123/");
  const words = "3.24 复制打开抖音 https://v.douyin.com/AbCd123/ 三步学会煮面";
  for (const mark of ["- ", "  * ", "12. ", "> ", "- [ ] ", "> 1) "]) {
    const text = `第一行\n${mark}${words}\n完`;
    assert.deepEqual(shared(text, findLinks(text)[0]), { raw: words, at: 4 + mark.length }, mark);
  }
  const cell = `| 一 | ${words} |`;
  assert.equal(shared(cell, findLinks(cell)[0]).raw, "https://v.douyin.com/AbCd123/");
  const bili = "先看【三步学会煮面】 https://b23.tv/AbCd123 再说";
  assert.equal(shared(bili, findLinks(bili)[0]).raw, "【三步学会煮面】 https://b23.tv/AbCd123");
});

const put = (text: string, raw: string, at: number): string => {
  const s = placeFor(text, raw, at, "[[面]]");
  return s ? text.slice(0, s.from) + s.text + text.slice(s.to) : text;
};

test("the link becomes a link to the note, where it stands by now", () => {
  const url = "https://b23.tv/a";
  assert.equal(put(`看 ${url} 吧`, url, 2), "看 [[面]] 吧");
  assert.equal(put(`新写的一行\n看 ${url} 吧`, url, 2), "新写的一行\n看 [[面]] 吧");
  assert.equal(put(`${url} 和 ${url}`, url, 19), `${url} 和 [[面]]`);
  assert.equal(put(`[面](${url}) 吧`, url, 4), `[面](${url}) [[面]] 吧`);
  assert.equal(put(`<${url}>`, url, 1), "[[面]]");
  assert.equal(put("删掉了", url, 0), "删掉了");
});
