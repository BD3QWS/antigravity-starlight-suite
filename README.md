<div align="center">

# ✦ 反重力 · 星穹整合套件 (`antigravity-starlight-suite`)

**只需一个零侵入套件，让你刚下的反重力，不再“反人类”。**

> **一站式零侵入整合**：☄️ **`v0.2-rc3` 星爆巨彗星 & 观赏片场** · ✨ **可选简体中文汉化**（`--with-zh` / `-WithZh`） · 🎨 **四图超清星穹皮肤 + 自动入夜** · 🌠 **3D 螺旋流星雨** · 🐱 **星语猫娘桌宠** · 🧠 **思考力度条**
>
> **许可说明**：代码 MIT / 美术素材非商业（详见 [`NOTICE.md`](./NOTICE.md)） · **安全说明**：CDP 调试端口仅监听本机 `127.0.0.1`（不对外网或局域网开放）

[![Version](https://img.shields.io/badge/版本-v0.2--rc3_星爆预览版-ec4899.svg)](#v02-rc1-星爆模式与观赏片场实机预览)
[![License: MIT](https://img.shields.io/badge/License-MIT_(仅原创代码)-7c5cff.svg)](./LICENSE)
[![零侵入](https://img.shields.io/badge/注入方式-100%25_零侵入_CDP-38bdf8.svg)](#零侵入原理解释)
[![中文汉化](https://img.shields.io/badge/中文支持-内置可选_zh--CN_汉化层-f472b6.svg)](#一键安装指南)
[![支持平台](https://img.shields.io/badge/平台-macOS_(稳定)_%7C_Windows_(GUI_安装器)-a855f7.svg)](#一键安装指南)

简体中文 | [English](./README.en.md)

</div>

---

## 🖼️ 效果预览（日常黄金双搭）

> **日常推荐组合**：**「暗紫星海 + 璀璨」**（极致璀璨，偶遇 3D 螺旋双子流星雨） & **「浅紫星海 + 柔和」**（天然静谧，全天专注办公不累眼）

| 🌌 暗紫星海 + 璀璨模式（极致璀璨） | 🌸 浅紫星海 + 柔和模式（天然静谧） |
| :---: | :---: |
| ![暗紫星海 + 璀璨模式实机预览](./docs/preview/starlight-dark-vivid.webp) | ![浅紫星海 + 柔和模式实机预览](./docs/preview/starlight-light-soft.webp) |

### ☄️ `v0.2-rc1` 星爆模式与观赏片场实机预览

> **全新上线「星爆（Starburst）」秀场档 & 「🎬 观赏模式」**：持续流星瀑 + 3D 螺旋纠缠双子/三子 + 7 星齐飞 + 剧场版水滴巨彗星坠落绽放 + 137 颗反重力升腾散星（支持 **⚪ 全白转场** / **✨ 柔光圣辉** 一键直选，重启自动回落璀璨日常档不累眼）

| ☄️ 剧场版巨彗星破空坠落（观赏模式） | 💥 超新星冲击波 · 反重力星环绽放 |
| :---: | :---: |
| ![星爆模式大彗星坠落实机预览](./docs/preview/starburst-comet.webp) | ![星爆模式超新星冲击波与反重力星环实机预览](./docs/preview/starburst-afterglow.webp) |

---

## ✨ 核心特性（`v0.2-rc3` 星爆全集）

全程 **零第三方依赖（无需 `npm install`）**、**100% 零侵入运行**（绝不改动 `Antigravity.app` / `Antigravity.exe` / `app.asar` 官方核心文件），官方随便升级，随时一键还原。

### 1. 四图对称星穹皮肤 & 自动入夜 & 8 境《星穹观象词典》（`star-skin.js`）
- **4 张超清 WebP 定稿壁纸（2×2 对称面板）+ 跨端口双记忆**：
  - **浅紫星海（推荐）**（`a-light`）& **暗紫星海（推荐）**（`a-dark`）：黄金宽幅构图，明亮静谧与夜间沉浸随心切换。
  - **浅紫特写**（`b-light`）& **暗紫特写**（`b-dark`）：满高顶边精裁 + 边缘导向动漫线稿锐化，异瞳与发丝清晰锐利。
  - **所选即所存**：采用 `localStorage + Cookie` 双时间戳跨端口持久化，退出时是什么壁纸、透明度与磨砂倍率，下次打开原样还原。
- **双界面衬底模式**：支持 **「磨砂轻泡」**（AI 逐段轻磨砂高可读）与 **「全透无底」**（输入框、气泡、侧边栏、顶栏彻底通透无遮挡）一键切换。
- **壁纸驱动自动入夜引擎**：即使宿主处于浅色模式，切到暗紫壁纸时也会自动启用深紫通透玻璃 + 智能文字/图标自适应（支持 `oklch`/`srgb` 全色域感知，保留代码 Diff 原色，兼容 Context Monitor Shadow DOM 弹窗与侧边栏悬浮操作羽化托底）。
- **《星穹观象词典》8 境动态首页标语**：实时读取当前所选模型的 React Fiber 剩余额度、恢复倒计时与服务状态，自动呈现 8 境星穹诗意文案——**悬停查看精确百分比与恢复倒计时**，面板支持一键切换 **「拍照标语（星穹无界，逸想成真）」** 或 **「预览 8 境」**：
  - 无限算力彩蛋：`星河蔽日，星芒耀彻九霄`
  - `80%+`：`星光就绪，今天想构建些什么？`
  - `50%–79%`：`星轨正明，前路皆可驰骋`
  - `20%–49%`：`星河未央，灵感仍在巡航`
  - `1%–19%`：`星辉尚存，尚可逆流而上`
  - 5h 短额度 `0%`：`长夜无星，唯有静待天明`
  - 周额度 `0%`（恢复等待 > 6h）：`星落琼崖，或有再升之刻`
  - 服务过载 / 维护（503）：`繁云遮天，总有散去之时`

### 2. 动态星穹 & 星爆大彗星 Canvas 引擎（`star-motion.js`）
- **四档随心切换**：**柔和**（静谧办公）、**璀璨**（含 1–3 分钟随机流星雨）、**星爆**（录屏/展示专用，重启自动安全回落璀璨）、**关闭**。
- **剧场版水滴巨彗星（支持连点多星并发齐飞）**：流线水滴炽白热核 + 贴身光学小光晕 + 4 颗分裂伴核 + 2D 径向真羽化镜头炫光 + 渐细双分叉离子/香槟金尘埃尾 → 坠落左下星海触发 12 道超新星射线、三层紫金星环冲击波与 114–137 颗 360° 喷涌后**反重力升腾**的棱星。
- **3D 螺旋绕飞双子 / 三子流星 & 7 星齐飞**：70% 概率触发闭式解析三维螺旋公转纠缠光带（30% 保留利落平行齐飞），搭配星爆专属稀有 7 星三色阶梯齐飞。
- **人物区纯净构图**：星爆模式下右侧人物区严守 0 四角/五角棱星，仅飘落左侧 60% 配比的轻盈百合花瓣并避让双眼。
- **🎬 观赏模式（录屏片场专用）**：开启后自动收起侧边栏并隐藏输入框上方推荐提示词、保留居中 Antigravity 标志与极简毛玻璃输入框，同步开启星爆密度超频与 `~1.40s` 极速巨彗星，并在下方提供 **⚪ 全白转场**（顶层 100% 满白屏 420ms，方便剪辑无缝卡点）与 **✨ 柔光圣辉**（短促柔光不盖画面直出漫天散星）两项直选，按 `Esc` 随时无损退出。
- **省电护航**：锁定 30fps + DPR ≤ 1.5 + 窗口失焦自动暂停（0% CPU）+ 全链路时间戳防 `NaN` 永不卡死保护。

### 3. 星语猫娘桌面挂件（`star-pet.js`）
- **双外观自由切换**：冷白大头 `:3` 眨眼猫 + 120 帧高清 Q 版敲代码动图。
- **漫画思考气泡**：双层矢量 SVG 粗线漫画气泡，摸头互动 + AI 输出完成自动蹦跳报喜。
- **合规柔音捏捏乐**：重新校准温和音量曲线，内置 **气泡轻弹**、**木质轻敲** 与 **静音** 模式，支持自由拖拽与左右贴边。

### 4. 内置可选简体中文汉化 & 思考力度条（国内用户强推）
- **零侵入简体中文汉化层（安装时加 `--with-zh` / `-WithZh` 一键开启）**：运行时实时汉化 Antigravity 桌面端核心界面、菜单、设置项、权限审批提示、相对时间与常用提示词，**无需额外再装其他汉化补丁，也不改动官方安装包**；想切回原版英文界面，安装时不带该参数即可。
- **思考力度条（Effort Slider）**：内置 MIT 开源协议的 [`antigravity-Codex-Claude-effort-slider`](https://github.com/LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider)（v1.4.0），直观调节推理深度。

---

## ⌨️ 职场老板键 & 快捷操作

| 快捷键（macOS / Windows） | 功能说明 |
| --- | --- |
| `⌘⇧B` / `Ctrl+Shift+B` | 循环切换壁纸 / 一键关闭壁纸 |
| `⌘⇧M` / `Ctrl+Shift+M` | 一键瞬间隐藏 / 呼出猫娘挂件 |
| `Esc` | 在「🎬 观赏模式」下随时一键无损退出 |
| 右下角 **✦ 星穹胶囊** | 打开控制面板（换壁纸、衬底模式、不透明度、星爆与观赏片场、8 境标语） |
| 右键猫娘 或 点击 **`⋯`** | 打开挂件设置（切款式、换音效、调音量/尺寸、贴边或隐藏） |

---

## 🚀 一键安装指南

### 环境要求
- **Node.js >= 18**（全程仅使用 Node 原生标准库，无需执行 `npm install`）
- 已安装 **Google Antigravity**

### macOS（稳定版）

```bash
git clone https://github.com/dqliming/antigravity-starlight-suite.git
cd antigravity-starlight-suite

# 一键安装（星穹全家桶 + 可选中文汉化层 + 桌面启动快捷方式）
./install.sh --with-zh --desktop

# 如果只需纯皮肤/动态星空/猫娘（保持官方英文界面）：
./install.sh
```

先完全退出当前运行的 Antigravity（`⌘Q`），随后运行以下命令（或双击桌面 `Antigravity Starlight.command`）：
```bash
~/.local/bin/agy-starlight
```

**一键干净卸载：**
```bash
./uninstall.sh
```

### Windows

运行 `Antigravity-Starlight-Setup.exe`（可从 Release 下载，或按下方命令从源码零依赖编译）。右上角可自由切换安装器界面语言（**English / 简体中文**，自动记忆且与 Antigravity 汉化开关独立）。选择需要启用的组件（壁纸、动态星空、猫娘挂件、推理力度条、可选 Antigravity 简体中文汉化），点击 **安装并重启** 即可创建 **Antigravity Starlight** 桌面快捷方式并自动重启 Antigravity。

点击壁纸行的 **编辑壁纸槽位…** 可管理 4 个常驻壁纸槽位：支持单张替换或一次批量导入 1–4 张图片、拖动预览调整 16:9 构图并缩放到 400%、为每个槽位单独重命名（同步显示在 Antigravity 壁纸菜单与右下角按钮）、切换浅色/深色磨砂色调、清空槽位（从菜单中隐藏）以及随时恢复默认。支持 JPEG、PNG、WebP、GIF 和 BMP，每张上限 12 MiB。

需要卸载时，在安装器中点击 **卸载** 即可清理文件并恢复原版启动。也可直接使用 PowerShell 安装或卸载（`-Restart` 自动重启，`-WithZh` 启用简体中文）：

```powershell
powershell -ExecutionPolicy Bypass -File .\windows\install.ps1 -Restart
powershell -ExecutionPolicy Bypass -File .\windows\uninstall.ps1 -Restart
```

在源码目录运行以下命令即可零依赖编译生成 `dist\Antigravity-Starlight-Setup.exe`（运行安装器仍需已安装 Antigravity 和 Node.js 18+；仅安装动态星空时可用 `Ctrl+Shift+J` 循环切换模式）：

```powershell
powershell -ExecutionPolicy Bypass -File .\windows\build-installer.ps1
```

### 按需裁剪打包（进阶）

不需要某个模块？可直接传入参数自由组合：
```bash
# 例如：只要壁纸和动态星空，不要猫娘和力度条
./install.sh --with-zh --no-pet --no-effort
```

---

## 🔒 零侵入原理解释

1. `scripts/build-bundle.mjs` 将核心脚本、四张 WebP 壁纸、猫娘贴图与合成音频打包为单个本地注入文件 `dist/starlight-bundle.js`，并自动执行 `node --check` 语法硬检。
2. `scripts/launch-starlight.mjs` 仅通过官方进程参数 `--remote-debugging-address=127.0.0.1 --remote-debugging-port=9229` 启动 Antigravity（**调试端口硬绑定并仅监听本机回环地址 `127.0.0.1`，局域网与外网均无法访问**），再借本地 Chrome DevTools Protocol（CDP）热注入 UI 层。
3. **官方安装包、`app.asar` 与个人账户配置丝毫不改**；想切回原版界面，只需退出后直接点开官方图标即可。

---

## 🗺️ `v0.2+` 后续规划

- ✅ **动态星空四档升级（柔和 / 璀璨 / 星爆 / 关闭）+ 观赏片场 + 8 境《星穹观象词典》**：已在 `v0.2-rc1` 落地，欢迎试用反馈！
- **人物微动混合路线**：首尾帧锁定无缝循环的发丝/星饰呼吸微动可选模式。
- **自定义皮肤包规范**：支持用户一键挂载自己的壁纸与桌宠素材。

---

## 📜 开源协议与版权边界

- 本仓库原创代码、构建脚本与启动器采用 **[MIT License](./LICENSE)** 开源。
- 角色人设、同人壁纸与上游开源组件署名详见 **[`NOTICE.md`](./NOTICE.md)** 与 **[`ASSETS.md`](./ASSETS.md)**。**严禁任何形式的商用或收费倒卖；版权方如有异议联系即删。**

## 共创与维护

本仓库为 BD3QWS 维护的派生版本。

**本派生版本的共创与维护**：[OpenAI Codex](https://github.com/codex)、[Google Antigravity](https://antigravity.google/)、[Anthropic Claude](https://github.com/claude)。
