# PVZ2GE 植物解码助手

[English](docs/English.md) · [Español](docs/Espanol.md)

给《植物大战僵尸 2：Gardendless》街机里的「植物解码」加了两个按钮。想看它一轮轮猜，就点 **自动推理**。只想拿今天的钻石，就点 **直接破解**。

[下载 AutoDecode-1.5.1.zip](https://github.com/LeonIdris/PVZ2GE-AutoDecode/releases/download/v1.5.1/AutoDecode-1.5.1.zip) · [版本记录](https://github.com/LeonIdris/PVZ2GE-AutoDecode/releases)

## 怎么装

1. 在游戏里按 F9，打开 GP-Next 的「模组」页。
2. 点「导入 ZIP」，选上面下载的压缩包，不用解压。已有旧版可以直接更新。
3. 确认信任脚本后启用模组，并开启 JS Modding。若提示重启，按提示操作。

进入「植物解码」，等开场动画结束，两个按钮就会出现在画面上方。不点按钮可以照常玩。

## 两种玩法

**自动推理**只看可用植物和每轮反馈。可以自己先猜几轮再交给它，已猜对的位置会保留。点「停止推理」可以接着自己玩，已经提交的这一轮仍会结算。

**直接破解**会读取本局答案并提交一次。开局用就是一步通关。中途再点，前面用掉的步数也算数。每日奖励次数照旧。

## 为什么有时会猜一个已经排除的答案？

比如两个位置都还没确定，试一组不可能全对的组合，有时反而能从「位置错误」和「部分正确」这两种提示里同时确定两个位置。推理时会比较这些试探和直接猜答案的预期钻石收益。候选太多时会抽样，所以不保证每局最优。

按 PC 版 0.16.31 开发。按钮支持简体中文、英语和西班牙语。遇到问题请在 [Issues](https://github.com/LeonIdris/PVZ2GE-AutoDecode/issues) 留下游戏版本、基础植物数、密码槽数和出错时的截图。

源码在 [mod](mod) 目录。用 Node.js 在仓库根目录运行 `node tests/solve.mjs` 可以模拟答题和切换语言。
