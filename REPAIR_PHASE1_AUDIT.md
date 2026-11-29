# WenJaper 液态玻璃修复 · 阶段一审计报告（只读）

执行：WorkBuddy ｜ 日期：2026-11-29 ｜ 状态：**未修改任何代码**
分工依据：ChatGPT 决策 / WorkBuddy 本地执行。本报告为阶段二（fix/liquid-glass-local-repair 分支实施）的输入。

---

## 1. 仓库状态

| 项 | 结果 |
|---|---|
| 项目路径 | `C:/Users/32886/Desktop/WenJasper` |
| 当前分支 | `main`，HEAD = `6ef54d6`（WebGL 组件版） |
| 本地/远端 main | 一致（`6ef54d6`） |
| 未提交修改 | **无被跟踪文件的修改**——工作区只有未跟踪的过程产物（12 份文档、prototype/、.learnings/、CAPABILITY_UPGRADE_REPORT.md、PROJECT_DESIGN_CONTRACT.md）。无用户代码修改需要保护 |
| 版本可得性 | main ✅ / `9389e01` ✅ / `fix/liquid-glass-fit`（远端，已 fetch）✅ / `fix/liquid-glass-contract-2026-11-29`（远端，已 fetch）✅ |

fetch 仅更新远端跟踪引用，未动工作区。

## 2. 四版本图谱（均为实测 diff，非推断）

```
47aac9e MVP → e8b2fb9 友链 → 9389e01 悬浮胶囊+SDF（Phase 3b 基线）
                                  └→ 6ef54d6 WebGL 组件版（= 当前 main）
                                       ├→ fix/liquid-glass-fit          （+6 commits，91+/56-）
                                       └→ fix/liquid-glass-contract-2026-11-29（+2 commits，536+/393-）
```

### main（6ef54d6，WebGL 组件版）
- 导航 = `single-bottom-tabs` CDN 组件；**无自研 SDF**（grep feDisplacementMap/buildMap/sdf-lens = 0）
- 4 个 `<liquid-glass>` 组件（导航/按钮组/主题开关/**Siri Wave**），全部带 wallpaper 折射
- **无任何玻璃 token**（grep `--glass-tint|--glass-blur` = 0）：材质渲染在组件库内部，契约参数（tint 0.24 / blur 16 / saturate 1.6）无法生效

### 9389e01（Phase 3b 基线，契约 §3 指定的视觉基准）
- 自研悬浮胶囊导航 + SDF 折射：位移图按计算样式圆角建模（`--nav-r: 20px`）、smoothstep C1、角部增益 ×1.15、强度 10、滤镜 region 外扩 48px
- glassy 仅 4 处（header/btn-ghost/status-card/to-top），token：tint 0.24 / blur 16px
- 移动端 `@media (max-width: 768px)` → blur 12px saturate 1.5
- 检测：blur 用 `CSS.supports`（✓ 契约 §6）；SDF 挂载用 UA 判定（注释注明 @supports 误报 url()，属已知权衡）
- 缺口：移动端条件**无 pointer:coarse**；无深色玻璃底 token（`grep body.dark` = 0）

### fix/liquid-glass-fit（main 修剪版，未验收）
- Siri Wave 已移除（glass-wave host + spec 删除）；组件尺寸修型（导航高 120→96、圆角 28→24/22）
- **仍为 WebGL CDN 方案**：3 组件保留、仍带 wallpaper 折射、仍无 token 化材质

### fix/liquid-glass-contract-2026-11-29（自研方案回归，未验收）
- **组件残留 = 0，CDN 依赖 = 0**；自研玻璃 + SDF 完整回归
- 与 9389e01 的 SDF 代码**逐字一致**（main.js 全文 diff 仅 51 行，全部为下述新增）
- 相对 9389e01 的 4 项增量：
  1. 主题切换增强：`localStorage` 持久化 + `prefers-color-scheme` 初始判定 + aria-pressed/aria-label + theme-color meta（main.js +46 行）
  2. 深色玻璃底 token：`--glass-bg: rgba(24,27,36, var(--glass-tint))`（9389e01 缺失）
  3. 移动端降级条件补全：`@media (max-width: 768px), (pointer: coarse)` → blur 12px saturate 1.6（对齐契约 §5 的"或"条件，saturate 与桌面统一）
  4. 导航白内边线移除（独立提交，仅删 1 行 style.css）

## 3. 导航 SDF 可靠性判定

**结论：contract 分支 ≈ 9389e01（同一实现，逐字一致），且 contract 在降级与主题维度上是严格超集。**

判定依据：
1. SDF 核心五要素在两版本完全相同：位移场生成（canvas 圆角矩形 SDF）、feImage 载体、feDisplacementMap、圆角自计算样式读取、ResizeObserver 防重建
2. 9389e01 的 SDF 是唯一经过**本地真实浏览器验证**的版本（Phase 3b：Chromium 悬浮+折射+滚动保持、Firefox 降级、移动端关折射、零报错，含像素 diff 证据）——contract 继承了这段代码
3. contract 的 4 项增量全部朝契约方向收敛（§5 降级条件、§1 深色可用性）
4. main/fit **没有 SDF**，导航折射交给组件库内部渲染，参数不可审计、行为不可控

风险评估：contract 分支出自 ChatGPT 侧实现，**其 4 项增量未经本地浏览器验证**（两分支均按用户说明仅作分析，不代表通过设计验收）。4 项增量为小规模、低风险改动（合计 ~170 行），但必须经阶段二 Phase A 本地复验。

## 4. 复用 / 重写 / 不继承清单

### 可直接复用（复用率约 95%）
- **contract 分支的 index.html / main.js / style.css 全部主体**：自研悬浮胶囊导航 + SDF 折射 + B 材料 token + 主题切换 + 降级链路
- 9389e01 的验证方法论：开关法像素 diff、双端截图、计算样式断言（测试脚本在 `~/.workbuddy/tools/labtest/`）

### 必须补齐/微调（Adapt，非重写）
1. **折射的"实际运行结果"验证**（契约 §6 字面要求）：当前链路 = CSS.supports（blur）+ UA（折射），缺运行时结果确认。建议：SDF 挂载后检测 feImage/feDisplacementMap 节点真实存在 + 首帧渲染无异常，失败则自动回落 blur-only 并移除 svg-refraction 类。小改动，main.js 单点
2. Phase A–E 逐项本地验证（contract 增量未实测）
3. README 与契约对齐（contract 的 README 改动质量未审，阶段二按需重写）

### 不应继承
- **main/fit 的整个 WebGL CDN 方案**：违反契约 §5（第三方玻璃 CDN）、§2（折射未限于导航——4 组件全带 wallpaper 折射）、§1（材质参数不受控）；且组件上下文生命周期复杂（重建时序问题已在历史测试中实测出现）
- main 的 Siri Wave（契约 §4 永久排除）
- fit 的组件尺寸参数（依附于组件方案，无独立价值）
- 9389e01 的移动端降级条件缺陷（缺 pointer:coarse）——contract 已修复，取 contract 版

## 5. 现有 main 与契约的冲突清单（按用户要求显式指出）

| 契约条款 | main 状态 | 判定 |
|---|---|---|
| §4 Siri Wave 永久移除 | siri-wave 组件在 GLASS_SPECS + index.html | **违反** |
| §2 导航是唯一折射组件 | 4 组件全部 wallpaper 折射 | **违反** |
| §5 不引入不必要第三方玻璃 CDN | `liquid-glass.js` CDN | **违反** |
| §1 B 平衡玻璃 token（tint 0.24/blur 16/saturate 1.6） | 无 token 化材质，参数不可控 | **违反** |
| §5 移动端关折射/blur 12px | 组件内部行为，无法按契约控制 | **违反** |
| §3 保留原背景与视觉识别 | 背景仍在，但视觉重心被组件化重排 | 部分违反 |

contract 分支对以上五项全部消解；对 §6 的"实际运行结果"验证仍有小缺口（见 §4-Adapt-1）。

## 6. 未验证声明（诚实边界）

- contract / fit 分支的运行时表现**未本地实测**（本阶段只读）
- Safari / iOS 无本机环境，任何版本均未实测
- contract 的主题持久化与深色 token 在真实浏览器中的表现待 Phase A 验证
- 报告中的全部差异结论来自 git diff/grep 实测，无推断成分

## 7. 阶段二建议起点（待 ChatGPT 指令）

- 基线选择：`fix/liquid-glass-contract-2026-11-29`（3ece378）作为 fix/liquid-glass-local-repair 的起点——它已包含 9389e01 全部已验证成果 + 4 项契约收敛增量
- Phase A 首项：本地运行验证导航 SDF（Chromium 悬浮+折射、滚动保持、圆角匹配），随后补折射运行时结果验证（Adapt-1）
