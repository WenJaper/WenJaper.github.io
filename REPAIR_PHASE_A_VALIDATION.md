# Phase A 基线复验报告（REPAIR_PHASE_A_VALIDATION）

日期：2026-11-29 ｜ 执行：WorkBuddy ｜ 分工：ChatGPT 决策 / WorkBuddy 本地执行与取证
基线：`fix/liquid-glass-local-repair` = `3ece378`（= `origin/fix/liquid-glass-contract-2026-11-29`，已核对一致）
**本轮性质：只读验证。未修改任何网站代码，未创建 commit，未推送。**

---

## 1. 实际测试环境

| 项 | 值 |
|---|---|
| OS | Windows（win32），Playwright 无头驱动 |
| Chromium | **156.0.8078.4**（桌面 1440×900 / 1600×1000 / 1100×800；移动模拟 390×844；触屏模拟 1000×800+hasTouch） |
| Firefox | **157.0**（1440×900） |
| 页面来源 | `file:///C:/Users/32886/Desktop/WenJasper/index.html`（本地分支工作区） |
| Safari / iOS | **NOT TESTED**（本机无该环境，如实声明） |
| 真机触屏 | **NOT TESTED**（模拟触屏替代：hasTouch + pointer:coarse 媒体查询实测） |

## 2. 测试矩阵（PASS=实际执行且符合预期 / FAIL=不符合 / NOT TESTED=无法执行）

### Chromium 桌面（1440×900）

| # | 测试项 | 结果 | 证据摘要 |
|---|---|---|---|
| D1 | 导航悬浮位置 | **PASS** | position=fixed，top=14px，宽 413px，居中偏差 0.0px |
| D1 | 导航圆角 | **PASS** | border-radius=20px（契约基线） |
| D1 | svg-refraction 挂载 | **PASS** | class="site-header glassy svg-refraction" |
| D1 | 玻璃 backdrop | **PASS** | 折射开启时 `url("#sdf-lens") saturate(1.6)`，blur 16px 由滤镜链 feGaussianBlur 承担（见 D2）；关闭后 `blur(16px) saturate(1.6)` |
| D2 | SDF 滤镜结构 | **PASS** | feGaussianBlur(stdDeviation=16) → feImage(data:URL 位移图) → feDisplacementMap(scale=20) |
| D2 | 位移图尺寸匹配 | **PASS** | 位移图实测 509×149 = 导航 413×53 + 2×48px region 外扩，逐像素级吻合 |
| D2 | 折射强度 | **PASS** | scale=20 = strength 10 × 2（Phase 2.5 验收值，未擅调） |
| D3 | 位移场几何 | **PASS** | 数值探测：中心 (128,128) 零位移；左缘 R=255 最大位移；角部 (218,218) 斜向（增益区生效）；margin 区有位移 |
| D3 | 折射真实生效 | **PASS** | Phase 3b 同款高频网格 + 测试态 ON/OFF 截图像素 diff = **399px**（阈值 2，区域 82967px）；仅位移差异可测得，非 blur 差异 |
| D3 | 关折射对照 | **PASS** | 移除类后 backdrop-filter 无 url()，截图对照已存盘 |
| D4 | 滚动稳定 | **PASS** | 滚动 2000px 后 top=14.0、折射类保持 |
| D5 | resize 1600×1000 | **PASS** | top=14、居中偏差 0.0px |
| D5 | 位移图重建 | **PASS** | 测试态注入使导航宽 413→533px 后位移图重建（ResizeObserver 生效）；纯视口 resize 下导航 max-content 宽度不变（413px），按设计跳过重建（正确行为） |
| D5 | resize 1100×800 | **PASS** | top=14、居中偏差 0.0px，无错位 |
| D6 | 导航按钮可点击 | **PASS** | elementFromPoint 命中 A 元素；点击"关于"后 scrollY=665 |
| D7 | 浏览器级缩放 | **NOT TESTED** | Playwright 无浏览器 zoom API；已用两次 viewport resize + 重建验证替代，真实缩放建议人工复核 |

### Firefox 157（1440×900）

| # | 测试项 | 结果 | 证据摘要 |
|---|---|---|---|
| F1 | 关闭 SDF 折射 | **PASS** | class="site-header glassy"（无 svg-refraction） |
| F1 | blur-only 降级 | **PASS** | backdrop-filter=`blur(16px) saturate(1.6)`，无 url() |
| F1 | 悬浮定位 | **PASS** | fixed，top=14.0 |
| F2 | 定位与交互 | **PASS** | 点击导航 scrollY=665；目检无布局错乱（E4） |

### 移动端模拟

| # | 测试项 | 结果 | 证据摘要 |
|---|---|---|---|
| M1 | ≤768px 关折射 | **PASS** | 390×844 下无 svg-refraction 类 |
| M1 | blur 降 12px | **PASS** | `blur(12px) saturate(1.6)` |
| M1 | 无横向溢出 | **PASS** | scrollWidth=390 = innerWidth |
| M1 | 胶囊在视口内 | **PASS** | left=136 / right=254 / vw=390，居中悬浮 |
| M1 | 菜单展开交互 | **PASS** | aria-expanded=true；展开为悬浮玻璃卡片（E4 目检） |
| M1 | **目检：无遮挡** | **FAIL（P2）** | 见 §6 缺陷单——hero 区状态卡与主题开关重叠 |
| M2 | pointer:coarse 关折射 | **PASS** | 1000×800+hasTouch（宽视口仅触屏条件）单独验证：无折射类、blur 12px——两条件独立生效 |

### 主题

| # | 测试项 | 结果 | 证据摘要 |
|---|---|---|---|
| T1 | 明暗切换 | **PASS** | 点击后 body.dark=true，aria-pressed=true |
| T1 | 深色玻璃 token | **PASS** | 深色下 header background=`rgba(24, 27, 36, 0.24)`（契约增量生效） |
| T2 | 刷新持久化 | **PASS** | reload 后 body.dark 保持（localStorage） |
| T3 | 系统深色初始 | **PASS** | colorScheme:dark 模拟下初始即深色（无点击），token 同步生效 |
| T3 | 系统浅色初始 | **PASS** | colorScheme:light 下初始浅色 |

**汇总：32 PASS / 0 FAIL（自动化断言）/ 1 NOT TESTED + 1 项 E4 目检缺陷（P2）**

## 3. 截图清单（原始文件，均保留）

路径前缀 `C:/Users/32886/Desktop/WenJasper/prototype/screenshots/`：

| 文件 | 内容 |
|---|---|
| `phase-a-chromium-top.png` | 桌面首屏：悬浮胶囊 + 折射玻璃（E4 目检通过） |
| `phase-a-chromium-scrolled.png` | 滚动 2000px 后状态 |
| `phase-a-chromium-resized.png` | 1600×1000 resize 后 |
| `phase-a-refraction-on-grid.png` | 折射 ON + 高频网格背景 |
| `phase-a-refraction-off-grid.png` | 折射 OFF 对照（同一背景） |
| `phase-a-theme-dark.png` | 深色模式（E4 目检通过：深色玻璃、文字清晰） |
| `phase-a-theme-light.png` | 切回浅色 |
| `phase-a-firefox-top.png` | Firefox 降级 blur-only（E4 目检通过） |
| `phase-a-mobile-390.png` | 移动端首屏（E4 目检发现 P2 重叠缺陷） |
| `phase-a-mobile-menu.png` | 移动端菜单展开（玻璃卡片正常） |
| `phase-a-touch-1000.png` | 触屏宽视口（coarse 降级） |
| `phase-a-results.json` | 全部断言原始数据 |

## 4. 控制台错误与警告

- **站点代码：0 error / 0 warning**（Chromium 桌面、Firefox、移动模拟、触屏模拟全部上下文）
- 唯一记录：`Canvas2D: willReadFrequently` 性能提示——来自**测试脚本自身的像素 diff 画布**，与站点代码无关

## 5. 关键计算样式与媒体查询结果（原始值）

- `.site-header`：position=fixed / top=14px / border-radius=20px / backdrop-filter=`url("#sdf-lens") saturate(1.6)`（折射态）｜`blur(16px) saturate(1.6)`（Firefox/关闭态）｜`blur(12px) saturate(1.6)`（≤768px 或 pointer:coarse）
- 深色：background=`rgba(24, 27, 36, 0.24)`
- `#sdf-lens`：feGaussianBlur stdDeviation=16 → feImage(data:image/png 509×149, preserveAspectRatio=none) → feDisplacementMap scale=20 / R / G
- media：`matchMedia('(max-width: 768px)')` 390px 下 matches=true；`matchMedia('(pointer: coarse)')` hasTouch 上下文下 matches=true

## 6. 已发现问题及复现步骤

### 缺陷 #1（P2 · 打磨级）：移动端 hero 区状态卡与主题开关重叠
- **现象**：390×844 下，"持续构建中"状态卡压在"深色模式"开关上方，开关右半与文字被遮挡
- **复现**：Chromium 视口 390×844 打开首页 → 目检头像下方区域；截图 `phase-a-mobile-390.png`
- **影响范围**：仅窄视口布局美观性；开关仍可点击（未被完全覆盖）、功能正常
- **归属**：基线继承的 hero 布局问题（contract 分支与 9389e01 同源）；**不在本轮修复**（Phase A 禁止改代码），列入 Phase B/C 修复候选，待 ChatGPT 决策
- **建议方向**（供决策参考）：移动端让状态卡改为独立流式行或与开关换行排列，不动桌面布局

### NOT TESTED 项
- Safari / iOS：本机无环境
- 真机触屏：以 pointer:coarse 模拟替代
- 浏览器级 zoom：Playwright 无 API，建议人工 Ctrl+/- 复核一次

## 7. 是否具备进入 Phase B 的条件

**具备。** 判定依据：
1. 基线 `3ece378` 的导航 SDF 全链路（悬浮/位移场/圆角匹配/强度/滚动/resize/重建/点击）在本机 32 项断言全过，折射有 399px 像素级证据，位移场数值几何探测与设计逐点吻合
2. 契约关键参数全部实测生效：tint 0.24（深浅两套 token）/ blur 16（滤镜链）+12（移动）/ saturate 1.6 / 导航唯一折射 / 移动端与 coarse 双条件关闭 / Firefox blur-only
3. 主题四项（切换/持久化/系统初始/深色 token）全过
4. 控制台干净；唯一 P2 视觉缺陷不阻塞结构修复，属可延后打磨项

**Phase B 前建议 ChatGPT 决策两项**：① 缺陷 #1（移动端重叠）是否纳入本轮修复范围；② 折射的"运行时结果验证"（阶段一 §4-Adapt-1，契约 §6 字面要求）放在 Phase B 还是 Phase C 实施。

**本轮到此停止：未进 Phase B，未修改代码，未创建 commit，未推送。**
