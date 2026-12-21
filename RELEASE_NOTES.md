# DeskMuse v0.2.1 · 桌面灵伴体验版

## 本次更新：流畅度修复
- 桌面工作台转头经过相邻方向平滑过渡，而不是瞬间切换大角度；键鼠动画与转头独立。
- 缓存工作台的身体与头部合成帧，静止时不重复重绘，减少透明窗口的实时渲染开销。
- 鼠标方向轮询间隔从 80 ms 缩至 33 ms，仅发送状态变化；悬浮窗失去焦点时仍保持正常渲染。
- 鼠标移动不会打断短时键盘动作；点击和按键动画响应更直接。
- 保留 v0.2.0 的姿势、衣柜、眨眼呼吸、可选本地按键提示和权限控制。

## 下载
| 操作系统 | 文件名 |
| --- | --- |
| macOS M 系列 | DeskMuse-v0.2.1-macos-arm64.zip |
| macOS Intel | DeskMuse-v0.2.1-macos-x64.zip |
| Windows 64 位 | DeskMuse-v0.2.1-windows-x64-setup.exe |
| Linux x64 | DeskMuse-v0.2.1-linux-x64.AppImage |

提供 `SHA256SUMS.txt` 校验文件。Mac 请解压后运行应用；如系统因测试版未商业签名/公证而拦截，建议从源码运行，不要全局关闭系统安全保护。

```bash
git clone https://github.com/wzc570738205/DeskMuse.git
cd DeskMuse
npm ci
npm start
```

启用全局联动需操作系统许可；macOS 需在「系统设置 → 隐私与安全性 → 输入监控」授权 DeskMuse 或原生辅助组件，然后点重试，必要时重启应用。本版对 macOS 的实际用户权限场景仍需在实体设备验收。Linux CI 在独立虚拟桌面进行模拟键鼠测试；Windows / macOS 构建验证不等于实际设备运行测试。

源码：[DeskMuse](https://github.com/wzc570738205/DeskMuse)
