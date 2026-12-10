# LinkDigest for Obsidian: Douyin, RedNote (Xiaohongshu), Bilibili, YouTube and TikTok links to Markdown notes with transcripts · 抖音 / 小红书 / B站 链接转笔记

An Obsidian plugin that turns a **Douyin (抖音), RedNote / Xiaohongshu (小红书), Bilibili (B站), TikTok or YouTube**
share link into a Markdown note: key points, a **timestamped video transcript** (video to text, 视频转文字), the text
inside images (OCR), and frontmatter with source, author, date and tags. WeChat articles (公众号), Weibo (微博),
Kuaishou (快手), Toutiao (今日头条), X and Instagram links work too.

*Published by LinkDigest, the company that runs the reading service this plugin calls. The plugin is MIT; reads use
LinkDigest credits (new accounts get 5 free credits, a link anyone has already read costs 0).* Website:
[linkdigest.dev](https://linkdigest.dev/?ref=github-obsidian) · [API docs](https://linkdigest.dev/docs?ref=github-obsidian) ·
[pricing](https://linkdigest.dev/pricing?ref=github-obsidian) · MCP server and SDK: [linkdigest-mcp](https://github.com/jcaiagent7143-ui/linkdigest-mcp)

![LinkDigest for Obsidian](assets/social-preview.png)

## Install · 安装

Not yet in Obsidian's community plugin list. Until it is, install it one of two ways:

- **BRAT:** install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin, run `BRAT: Add a beta plugin for testing`
  and enter `jcaiagent7143-ui/linkdigest-obsidian`.
- **By hand:** download `main.js`, `manifest.json` and `styles.css` from the
  [latest release](https://github.com/jcaiagent7143-ui/linkdigest-obsidian/releases/latest) into
  `<your vault>/.obsidian/plugins/linkdigest/`, then turn on LinkDigest under Settings → Community plugins.

还没进 Obsidian 社区插件列表，先用 BRAT（输入 `jcaiagent7143-ui/linkdigest-obsidian`），或从 Release 下载 `main.js`、`manifest.json`、`styles.css` 放进 `.obsidian/plugins/linkdigest/`，再在「设置 → 第三方插件」里启用。

| Platform 平台 | What the note holds 笔记内容 |
|---|---|
| Douyin 抖音 | timestamped transcript, on-screen text, key points 逐字稿、画面文字、要点 |
| RedNote / Xiaohongshu 小红书 | every image read (OCR), caption, key points 每张图的文字、正文、要点 |
| Bilibili B站 | timestamped transcript, key points 逐字稿、要点 |
| YouTube, TikTok | transcript, key points |
| 公众号, 微博, 快手, 今日头条, X, Instagram | text, images, transcript where there is video |

## 中文

把一条 **抖音 / 小红书 / B站 / TikTok / YouTube**（也支持公众号、微博、快手、头条、X、Instagram）链接变成一篇 Markdown 笔记：要点、带时间戳的逐字稿、图片里的文字，外加来源、作者、发布时间、标签的 frontmatter。

### 怎么用

1. 在 [linkdigest.dev/app/keys](https://linkdigest.dev/app/keys?ref=github-obsidian) 登录并创建 API Key（新账号送 5 积分，不用绑卡）。
2. Obsidian →「设置 → 第三方插件 → LinkDigest」，粘贴 Key。
3. 在 App 里「分享 → 复制链接」，回到 Obsidian，点左侧的链接图标（或命令面板：`LinkDigest: Paste a link and create a note`）。剪贴板里的链接会自动填好，回车。
4. 笔记写进 `LinkDigest/` 文件夹（可在设置里改），并自动打开。

也可以选中笔记里的一段分享文字，运行 `LinkDigest: Create a note from the selected link`：会生成新笔记，并把选中的文字换成 `[[笔记名]]`。

先试这条（已缓存，0 积分）：

```
https://www.xiaohongshu.com/discovery/item/6a6bf662000000002402de7e?xsec_token=CBCe01s1uyd2C8uMx6ycYcnEwPV5_31OX1u_I19FCSd54=&xsec_source=app_share
```

### 费用

- 别人读过的链接：0 积分。
- 新链接：图文笔记约 1–3 积分，视频 1 积分 + 每分钟 1 积分。
- 积分用完：支付宝 ¥9.9 买 50 积分，一次性、不订阅（[价格](https://linkdigest.dev/pricing?ref=github-obsidian)）。

### 网络与账号说明

- 插件只连接 `https://linkdigest.dev/api/v1/digest`，发送你粘贴的链接和你的 API Key，不发送库里的其他内容。
- 需要 LinkDigest 账号和 API Key；新链接按积分计费（见上）。
- Key 只保存在本库的插件设置里（`.obsidian/plugins/linkdigest/data.json`）。

## English

Turn a **Douyin, RedNote (Xiaohongshu), Bilibili, TikTok or YouTube** link (also WeChat articles, Weibo, Kuaishou, Toutiao, X, Instagram) into a Markdown note: key points, a timestamped transcript, the text inside images, and frontmatter with source, author, date and tags.

### Use

1. Sign in at [linkdigest.dev/app/keys](https://linkdigest.dev/app/keys?ref=github-obsidian) and create an API key (new accounts get 5 free credits, no card).
2. Obsidian → Settings → Community plugins → LinkDigest, paste the key.
3. In the app, Share → Copy link. In Obsidian, click the link icon in the ribbon (or run `LinkDigest: Paste a link and create a note`). The link on your clipboard is filled in; press Enter.
4. The note is written to `LinkDigest/` (change it in settings) and opened.

Or select share text in a note and run `LinkDigest: Create a note from the selected link`: a new note is made and the selection becomes `[[note name]]`.

Try this one first (already read, 0 credits): the RedNote link in the Chinese section above.

### Cost

- A link someone already read: 0 credits.
- A new link: about 1–3 credits for an image post; a video is 1 credit plus 1 per minute.
- More credits: ¥9.9 by Alipay or $1.50 by card for 50, one-off, no subscription ([pricing](https://linkdigest.dev/pricing?ref=github-obsidian)).

### Network use

- The plugin connects only to `https://linkdigest.dev/api/v1/digest`, sending the link you paste and your API key. Nothing else from your vault is sent.
- It requires a LinkDigest account and API key; new links are paid for in credits (above).
- The key is stored only in this vault's plugin settings (`.obsidian/plugins/linkdigest/data.json`).

## Build

```
npm install
npm run build   # type-checks src/ and writes main.js
```

Release assets: `main.js`, `manifest.json`, `styles.css`.

MIT licence.
