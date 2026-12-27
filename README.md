# 简历轰炸机

[直接开玩](https://tangyihang-jiayou.github.io/resume-raid/) · [离线版和实机短片](https://github.com/tangyihang-jiayou/resume-raid/releases/latest)

![简历轰炸机游戏封面](assets/cover.jpg)

应届猫，零年经验，简历无限。初面海投、二面选天赋、终面打鲨总，赢了就能反过来面试老板。共六种结局。

- 手机拖动、电脑移动鼠标或用方向键。自动投递，避开红色弹幕与光柱，接住绿色内推。
- 怒气满时，手机松手、电脑点击或按空格。大招期间无敌，弹幕变金币。
- 成绩和图鉴仅保存在当前浏览器。战报在本地生成，薪资为游戏分数。

网页使用原生 Canvas 与 Web Audio。无需构建，运行 `python3 -m http.server 8000 --bind 127.0.0.1` 后访问 `http://127.0.0.1:8000/`。用 `node --test` 测试规则，用 `node tools/pack.js` 生成可直接打开的 `lab/resume-raid.html`。

美术由 OpenAI ImageGen 辅助制作。Noto Sans SC 中文子集及 Lilita One 的 OFL 授权随字体放在 assets 目录。
