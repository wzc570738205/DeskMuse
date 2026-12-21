# DeskMuse v0.2.0 · 桌面灵伴体验版

## 本次更新
- macOS 改用原生 CoreGraphics 只读全局事件监听，提供输入监控权限状态、权限设置和重试入口；Windows / Linux X11 保留本地事件兼容层。
- 初始站姿 16 方向视线跟随；全新工作台 8 方向转头，与键盘、鼠标动作组合。
- 可选按键提示：只显示单个物理键名，约半秒后淡出；默认关闭，不读取输入文本、不记录历史、不上传。macOS 安全输入期间隐藏提示。
- 所有内置姿势和两套衣服组合支持待机眨眼与轻微呼吸；自定义图片支持呼吸。保留姿势编辑器、导入透明图、自定义衣柜及桌面大小/置顶/穿透等功能。

## 下载
| 操作系统 | 文件名 |
| --- | --- |
| macOS M 系列 | DeskMuse-v0.2.0-macos-arm64.zip |
| macOS Intel | DeskMuse-v0.2.0-macos-x64.zip |
| Windows 64 位 | DeskMuse-v0.2.0-windows-x64-setup.exe |
| Linux x64 | DeskMuse-v0.2.0-linux-x64.AppImage |

提供 `SHA256SUMS.txt` 校验文件。Mac 请解压后运行应用；如系统因测试版未商业签名/公证而拦截，建议从源码运行，不要全局关闭系统安全保护。

```bash
git clone https://github.com/wzc570738205/DeskMuse.git
cd DeskMuse
npm ci
npm start
```

启用全局联动需操作系统许可；macOS 需在「系统设置 → 隐私与安全性 → 输入监控」授权 DeskMuse 或原生辅助组件，然后点重试，必要时重启应用。本版对 macOS 的实际用户权限场景仍需在实体设备验收。Linux CI 在独立虚拟桌面进行模拟键鼠测试；Windows / macOS 构建验证不等于实际设备运行测试。

源码：[DeskMuse](https://github.com/wzc570738205/DeskMuse)
