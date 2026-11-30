<div align="center">

# ✦ 反重力 · 星穹整合套件 (`antigravity-starlight-suite`)

**只需一个零侵入套件，让你刚下的反重力，不再“反人类”。**

> **一站式零侵入整合**：✨ **可选简体中文汉化**（`--with-zh` / `-WithZh`） · 🎨 **四图超清星穹皮肤 + 自动入夜** · 🌠 **动态星空流星雨** · 🐱 **星语猫娘桌宠** · 🧠 **思考力度条**
>
> **许可说明**：代码 MIT / 美术素材非商业（详见 [`NOTICE.md`](./NOTICE.md)） · **安全说明**：CDP 调试端口仅监听本机 `127.0.0.1`（不对外网或局域网开放）

[![License: MIT](https://img.shields.io/badge/License-MIT_(仅原创代码)-7c5cff.svg)](./LICENSE)
[![零侵入](https://img.shields.io/badge/注入方式-100%25_零侵入_CDP-38bdf8.svg)](#零侵入原理解释)
[![中文汉化](https://img.shields.io/badge/中文支持-内置可选_zh--CN_汉化层-f472b6.svg)](#一键安装指南)
[![支持平台](https://img.shields.io/badge/平台-macOS_(稳定)_%7C_Windows_(Beta_·_已初测跑通)-a855f7.svg)](#一键安装指南)

简体中文 | [English](./README.en.md)

</div>

---

## 🖼️ 实机封面 · 两大黄金搭配

> **官方推荐组合**：**「暗紫星海 + 璀璨」**（极致璀璨，偶遇异色双子流星雨） & **「浅紫星海 + 柔和」**（天然静谧，全天专注办公不累眼）

| 🌌 暗紫星海 + 璀璨模式（极致璀璨） | 🌸 浅紫星海 + 柔和模式（天然静谧） |
| :---: | :---: |
| ![暗紫星海 + 璀璨模式实机预览](./docs/preview/starlight-dark-vivid.webp) | ![浅紫星海 + 柔和模式实机预览](./docs/preview/starlight-light-soft.webp) |

---

## ✨ 核心特性（`v0.1.0` 首发全家桶）

全程 **零第三方依赖（无需 `npm install`）**、**100% 零侵入运行**（绝不改动 `Antigravity.app` / `Antigravity.exe` / `app.asar` 官方核心文件），官方随便升级，随时一键还原。

### 1. 四图对称星穹皮肤 & 自动入夜引擎 & 开屏随额标语（`star-skin.js`）
- **4 张超清 WebP 定稿壁纸（2×2 对称面板）**：
  - **浅紫星海（推荐）**（`a-light`，默认壁纸）：黄金折中宽幅构图，明亮柔和不累眼。
  - **暗紫星海（推荐）**（`a-dark`）：深邃暗紫星空，夜间沉浸感拉满。
  - **浅紫特写**（`b-light`）& **暗紫特写**（`b-dark`）：满高顶边精裁 + 边缘导向动漫线稿锐化，异瞳与发丝清晰锐利。
- **双界面衬底模式**：支持 **「磨砂轻泡」**（AI 逐段轻磨砂高可读）与 **「全透无底」**（输入框、气泡、侧边栏、顶栏彻底通透无遮挡）一键切换。
- **壁纸驱动自动入夜引擎**：即使宿主处于浅色模式，切到暗紫壁纸时也会自动启用深紫通透玻璃 + 智能文字/图标自适应（保留代码 Diff 绿 `+108` / 红 `-18` 等原色）、自动压暗纯白权限审批卡并杜绝白底白字、消除嵌套列表框中框。
- **首页开屏标语随剩余额度（Quota / Token 档位）5 档动态变化**：自动读取当前所选模型的实时剩余额度，把原版单调问候语动态切换为 5 档星穹诗意标语——**鼠标悬停即可查看当前模型精确剩余百分比**，点击标语或打开右下角面板可一键切换 **「拍照标语（星穹无界，逸想成真）」** 或 **「预览 5 档」**：
  - `80%+`：`星光就绪，今天想构建些什么？`
  - `50%–79%`：`星轨正明，前路皆可驰骋`
  - `20%–49%`：`星河未央，灵感仍在巡航`
  - `1%–19%`：`星辉尚存，尚可逆流而上`
  - `0%`：`长夜无星，唯有静待天明`

### 2. 动态星穹 Canvas 引擎（`star-motion.js`）
- **固定位置真实光学星空**：4× 超采样离屏无硬十字恒星，61% 上半屏 / 39% 下半屏分布，50% 星辉暖黄 + 50% 清月白自然呼吸闪烁。
- **1:1 复刻三色半彩四角棱星 & 百合花瓣**：冷紫 50% / 冰蓝 25% / 香槟月白 25% 锐利内凹棱星、金边五角星与飘逸花瓣（75% 轻落 / 25% 反重力缓升）。
- **流星、双子流星与流星雨**：55% 金 / 25% 紫 / 20% 蓝三色流星；提供 **柔和（静谧办公）**、**璀璨（含 1–3 分钟随机流星雨与稀有 3 星齐飞）**、**关闭** 三档。
- **省电护航**：锁定 30fps + DPR ≤ 1.5 + 窗口失焦自动暂停（0% CPU）。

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
| 右下角 **✦ 星穹胶囊** | 打开控制面板（换壁纸、衬底模式、不透明度、动态星空、标语开关） |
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

### Windows（Beta · 已初测跑通）

在仓库目录打开 PowerShell：
```powershell
git clone https://github.com/dqliming/antigravity-starlight-suite.git
cd antigravity-starlight-suite

# 一键安装（含中文汉化层，自动在桌面生成静默无黑框快捷方式）
powershell -ExecutionPolicy Bypass -File .\windows\install.ps1 -WithZh

# 或保持官方英文界面：
powershell -ExecutionPolicy Bypass -File .\windows\install.ps1
```

先完全退出正在运行的 Antigravity，随后直接双击桌面上的 **`Antigravity Starlight`** 即可静默启动。

**一键干净卸载：**
```powershell
powershell -ExecutionPolicy Bypass -File .\windows\uninstall.ps1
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

## 🗺️ `v0.2` 迭代预告

- **动态星空三档升级（柔和 / 璀璨 / 星爆）**：大彗星坠落散星特效 + 7 星豪华流星雨。
- **人物微动混合路线**：首尾帧锁定无缝循环的发丝/星饰呼吸微动可选模式。
- **自定义皮肤包规范**：支持用户一键挂载自己的壁纸与桌宠素材。

---

## 📜 开源协议与版权边界

- 本仓库原创代码、构建脚本与启动器采用 **[MIT License](./LICENSE)** 开源。
- 角色人设、同人壁纸与上游开源组件署名详见 **[`NOTICE.md`](./NOTICE.md)** 与 **[`ASSETS.md`](./ASSETS.md)**。**严禁任何形式的商用或收费倒卖；版权方如有异议联系即删。**
