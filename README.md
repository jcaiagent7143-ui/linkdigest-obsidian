# LinkDigest for Obsidian: 抖音、小红书、B站、YouTube 链接转笔记（视频转文字） · video links to notes with transcripts

Paste a link from **Douyin (抖音), RedNote / Xiaohongshu (小红书), Bilibili (B站), YouTube or TikTok**. A few moments later the post is a
note in your vault: what was said with its times, the words on the screen, the text in the pictures, the key points, and where it came from.
WeChat articles (公众号), Weibo (微博), Kuaishou (快手), X and Instagram work too.

*Published by LinkDigest, the maker of the reading service behind this plugin. The plugin itself is open source (MIT).*
[linkdigest.dev](https://linkdigest.dev/?ref=github-obsidian) · [pricing](https://linkdigest.dev/pricing?ref=github-obsidian) · [privacy](https://linkdigest.dev/privacy) · [support](https://linkdigest.dev/support)

![一条 B站 视频变成的笔记：要点和逐字稿都带时间 · A note made from a Bilibili video (sample text)](assets/note.png)

## 中文

AI 和 Obsidian 都看不到视频里说了什么，LinkDigest 帮你读成文字，写进笔记。

### 怎么用

1. 在 App 里点「分享」，再点「复制链接」。
2. 回到 Obsidian，点左侧的链接图标，把整段分享文字粘贴进去，按回车。
3. 笔记写进 `LinkDigest/` 文件夹（设置里可以改），并自动打开。

![粘贴分享文字，按「生成笔记」](assets/paste.png)

第一条不用登录，先写进要点。要逐字稿，在笔记末尾按一下「登录，写进这篇笔记」，用邮箱或 Google 登录一次，全文就自动写进同一篇笔记，不扣积分。之后粘贴链接，直接得到全文。

- **逐字稿带时间。** B站和 YouTube 的时间点一下，就跳到视频的那一秒。
- **一次多条。** 笔记里选中几段分享文字，右键选「把这些链接变成笔记」，原来的链接换成 `[[笔记名]]`。
- **长视频可以接着读。** 先读到的部分写进笔记，后面讲什么、接着读在笔记末尾。
- **不重复。** 同一条链接再贴一次，直接打开已有的笔记。
- **手机上也能用**，支持中文和英文界面。

想先看看效果，可以贴我们网站上的这条示例（0 积分）：`https://v.douyin.com/VeXgdE_QwTE`

### 账号和费用

- 第一条不用账号。逐字稿需要 LinkDigest 账号，新账号一般会送 5 个免费积分，不用绑卡。
- 图文 1 积分起；视频 1 积分，再加每分钟 1 积分。整条读完的链接，再打开不扣积分；读不成不扣。
- 积分用完后要付费才能读新链接：¥36 买 250 积分，或 ¥9.9 买 50 积分。一次性付款，不会自动续费，买的积分不过期。

### 联网和隐私

- 插件只连接 `https://linkdigest.dev`：发送你粘贴的链接，登录以后再加上你的 Key。笔记库里的其他内容不会发送。
- LinkDigest 的服务器读取这条公开内容，把文字发回来。服务端保存什么、保存多久，见[隐私政策](https://linkdigest.dev/zh/privacy)。
- 插件里没有统计代码，也没有广告。登录和付款在你的浏览器里打开。
- Key 存在 Obsidian 的本机密钥库里（旧版 App 存在本机的应用数据里），不写进笔记，也不随库同步。
- 打开「把链接变成笔记」窗口时，插件看一眼剪贴板：里面有链接就先填好，没有就不用。按回车之前什么都不发送，剪贴板也不保存。

## English

Obsidian cannot watch a video. LinkDigest reads it and writes the words into your note.

### Use

1. In the app, press Share, then Copy link.
2. In Obsidian, click the link icon in the ribbon, paste the whole share text and press Enter.
3. The note is written to the `LinkDigest/` folder (change it in the settings) and opens.

![The transcript in the note, with chapters and times (sample text)](assets/transcript.png)

The first link needs no account and gives you the key points. For the transcript, press the button at the end of the note and sign in once with
your email or Google: the whole text goes into the same note for 0 credits. From then on a pasted link gives you the whole text at once.

- **The transcript carries its times.** On Bilibili and YouTube a click on the time opens the video at that second.
- **Many at once.** Select several shared links in a note, right-click and turn them into notes; each link becomes `[[its note]]`.
- **Long videos can be read on.** The part that was read is in the note, with what comes next and a button to go on.
- **No doubles.** The same link opens the note you already have.
- **Works on phones**, in English and Chinese.

To see what comes out, paste this example from our site (0 credits): `https://v.douyin.com/VeXgdE_QwTE`

### Account and payment

- The first link needs no account. Transcripts need a LinkDigest account; new accounts usually start with 5 free credits, no card.
- A picture post costs 1 credit and up; a video 1 credit plus 1 per minute. A link you have read to the end opens again for 0 credits, and a failed read costs nothing.
- When your credits are used up, new links need a payment: $5 for 250 credits, or $1.50 for 50. Paid once, no subscription, and they never expire.

### Network use and privacy

- The plugin connects to `https://linkdigest.dev` only. It sends the link you paste and, after you sign in, your key. Nothing else in your vault is sent.
- LinkDigest's server reads the public post and sends the text back. What it keeps and for how long: [privacy policy](https://linkdigest.dev/privacy).
- No telemetry and no ads in the plugin. Signing in and paying happen in your browser.
- The key is kept in the app's own secret storage on this device (in local app data on older versions), never in a note and never synced with the vault.
- When you open the window for a link, the plugin looks at the clipboard and fills in a link if there is one. Nothing is sent before you press Enter, and the clipboard is not stored.

## Install · 安装

- **BRAT:** install [BRAT](https://github.com/TfTHacker/obsidian42-brat), run its command for adding a beta plugin and enter `jcaiagent7143-ui/linkdigest-obsidian`.
- **By hand · 手动:** put `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/jcaiagent7143-ui/linkdigest-obsidian/releases/latest)
  into `<vault>/.obsidian/plugins/linkdigest/` and turn LinkDigest on under Settings → Community plugins. 把这三个文件放进上面的文件夹，再到「设置 → 第三方插件」里启用。

## Build

```
npm ci
npm run check
npm test
npm run build
```

`src/` holds the source, `tests/` the tests with made-up posts. Problems and wishes: [issues](https://github.com/jcaiagent7143-ui/linkdigest-obsidian/issues) or support@linkdigest.dev.
