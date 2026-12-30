# 植物解码助手

[English](https://github.com/LeonIdris/PVZ2GE-AutoDecode/blob/main/docs/English.md) · [Español](https://github.com/LeonIdris/PVZ2GE-AutoDecode/blob/main/docs/Espanol.md)

为《植物大战僵尸 2：Gardendless》街机模式中的「植物解码」添加自动推理和直接破解功能。

## 功能

### 自动推理

根据每轮猜测的反馈推断正确答案，自动完成后续操作。

可以在任意一轮开始或停止推理，也可以先自行猜测几轮，再交给助手完成。

### 直接破解

直接读取本局答案并提交。

在游戏开始时使用即可一步通关。中途使用仍会保留此前消耗的步数，每日奖励次数不变。

## 下载与安装

[下载最新版本](https://github.com/LeonIdris/PVZ2GE-AutoDecode/releases/latest)

按 F9 打开 GP-Next，开启 JS Modding，在模组管理中导入 ZIP 文件并启用。

进入植物解码，等待开场动画结束后即可使用。

## 推理原理

助手会根据已知反馈排除不可能的答案，并比较不同猜测组合的预期钻石收益。

在某些情况下，尝试一个已被排除的组合能够获得更多有效信息，从而减少后续猜测次数。

候选组合较多时采用抽样计算，不保证每局都能得到最优解。

## 语言支持

- 简体中文
- English
- Español

## 许可协议

[MIT](LICENSE) 仅适用于 LeonIdris 有权独立授权的原创代码和文档。游戏原有内容和第三方素材仍受各自的许可条款约束。
