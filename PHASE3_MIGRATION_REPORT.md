# Phase 3 迁移报告 — Liquid Glass 正式站落地

日期：2026-11-28 ｜ 依据：`PHASE3_EXECUTION_PLAN.md` v3（批 0–4）+ 用户指令「按文档手术级实行，完善 HTML」
本报告区分状态口径：**已实现并实测通过 / 部分实现 / 模拟验证 / 未测试**。

---

## 一、执行概览

| 批次 | 内容 | 状态 |
| --- | --- | --- |
| 批 0 | 方案 B 备份（patch + zip + manifest）+ 五步恢复演练 | ✅ 全部通过 |
| 批 1 | B 材质 tokens、`.glassy` 重构、10 处玻璃摘除、反模式清除、HTML 完善 | ✅ 完成，验收通过 |
| 批 2 | 导航 SDF 折射最小移植（唯一折射件） | ✅ 完成，实测折射生效 |
| 批 3 | reveal/玻璃共存修复、移动端降档、触控反馈、可选导航收缩（默认关） | ✅ 完成 |
| 批 4 | Chromium/Edge/Firefox 回归、像素对照、S1–S8 验收 | ✅ 完成（Safari/iPhone 未测试） |

## 二、批 0：备份与恢复演练（方案 B）

- 备份目录（仓库外）：`C:/Users/32886/Desktop/WenJasper-backup-phase3/`
  - `phase3-base.patch`（20.9KB，`git diff HEAD --binary`，基准 `e8b2fb9`，含全部已跟踪文件改动）
  - `phase3-untracked.zip`（59.3MB，10 份 md + prototype/ 全部 88 个文件）
  - `phase3-manifest.tsv`（98 项：相对路径|字节|SHA-256）+ `MANIFEST.md`（B0 四项备份前状态 + 演练记录）
  - 双写副本在 `.workbuddy/snapshot/`（gitignore 内）
- 五步演练全过：基线逐字节校验（git hash-object == rev-parse HEAD）→ apply 空跑+实际应用（4 文件 SHA-256 与工作区全等）→ 反向 apply 实际回退确认 → zip 解包 98 项逐条哈希全等。
- CRLF 记录：本机 `core.autocrlf=true`，恢复时须 `git -c core.autocrlf=false apply`（工作区为 LF），已写入 MANIFEST。
- 恢复方式（如需回滚本迁移）：`git -c core.autocrlf=false apply -R phase3-base.patch`，未跟踪文件从 zip 解包覆盖。

## 三、批 1：基础视觉重构（A 类处置逐项落实）

**保留**（来自 A 类玻璃预览版）：页面结构/文案、GitHub API 数据加载、导航交互与移动菜单、`.bg-scene` 背景层（折射对象）、skip-link/焦点样式/降级骨架。

**修改**：
- 材质 tokens：tint 0.30→**0.24**、blur 28px→**16px**、sat 2→**1.6**（B 平衡方案，变量化 `--glass-tint/--glass-blur/--glass-sat`）
- `.glassy` 重构：三层白色 inset（0.95/0.28/0.14）→ 顶部受光渐变 `::before`（静态 0.22→0，22px 高）+ 弱白顶缘 0.35 + 底部环境遮蔽 `-10px 24px -18px`
- 玻璃挂载 14 → **4**：保留 `header`(L60) / `btn-ghost`(L89) / `status-card`(L107) / `to-top`(L206)；摘除 10：stats、6×skill li、project-card 静态+动态模板、contact-card —— 内容层全部回归实色
- HTML 完善：移除全部 TODO 占位（hero/关于/技能/联系文案定稿）；假邮箱 `hello@example.com` 改为 GitHub 联系按钮（附换回 mailto 的注释）；新增 `theme-color` meta

**删除**（反模式清零，grep 验证）：`feTurbulence` 整面噪声折射（index.html 滤镜 defs）、`glass-sheen` background-position 扫光动画、`bg-hue` 全屏 hue-rotate、`bg-blob-d` 第四光斑。

**验收**：`grep glassy index.html` = 4 ✓、`main.js` 代码挂载 = 0 ✓、反模式零残留 ✓、`node --check` 通过 ✓。

## 四、批 2：导航 SDF 折射（全站唯一折射件）

- 实现（`main.js` `setupHeaderRefraction`，最小移植自实验室 Phase 2.5 验收方案）：
  - 位移图：canvas 生成圆角矩形 SDF，**中心严格零位移**，边缘带（min 边 24%，clamp 20–72px）smoothstep C1 连续剖面**向内压缩**，无整面噪声
  - 滤镜（全站单实例 `#sdf-lens`）：`feGaussianBlur(16)` → `feImage(位移图, preserveAspectRatio=none)` → `feDisplacementMap(scale=28)`
  - region 外扩 48px（防边缘材质断层，实验室诊断实证）
  - 生命周期：单 ResizeObserver + rAF 节流 + 尺寸未变不重建（`sdfRebuildMs` 可记录，实测 18–74ms/次）
- CSS 双层降级（显式结构）：
  ```css
  .site-header.glassy { backdrop-filter: blur(16px) saturate(1.6); }              /* 基础层 */
  .site-header.svg-refraction { backdrop-filter: url(#sdf-lens) saturate(1.6); }  /* 增强层（Chromium） */
  ```
  扩散由滤镜内 feGaussianBlur 承担（16px 与基础层一致）→ **折射 ON/OFF 的唯一差异 = 边缘位移**，可像素级验证。
- JS 能力判定保留 UA 双信号（`window.chrome` 在 headless 缺失的坑已规避）；滤镜节点就绪后才挂增强类（避免 url() 短暂指向空滤镜）。

## 五、批 3：交互与响应式

- **reveal/玻璃共存修复**：含 `.glassy` 后代的 `.reveal` 容器（hero-copy、hero-visual）自动加 `reveal-solid`（纯位移入场）——修复「祖先 opacity<1 创建 backdrop root → 玻璃入场期空采样」的 Phase 1 审查 P1 bug。
- **移动端**：≤768px 或 `(pointer: coarse)` → 折射类移除、blur 12px / sat 1.5。
- **触控反馈**：`hover:none` 环境按钮/卡片/友链 `:active` 按压（scale 0.97）。
- **导航滚动收缩**：实现为可选项，`NAV_CONDENSE_ENABLED = false` 默认关闭（按计划要求）。

## 六、批 4：回归验收数据（S1–S8）

| 项 | 结果 | 证据（`prototype/screenshots/phase3-*`） |
| --- | --- | --- |
| S1 三状态区域完整性 | 通过：页首/滚动 800px/缩放 1100×900 三态截图正常，边缘无断层 | `phase3-s1-{top,scrolled,resized}-full.png` |
| S2 折射 ON/OFF 像素对照 | **ON 与 OFF 文件字节不同**（14751B vs 16232B，-9.1%）；低频渐变背景下可见像素差 0（mean 0.06/255，均匀渐变位移后仍为同一渐变，物理正确） | `phase3-s2-{on,off}-top.png` |
| S3 三态对照 | **scale=0 滤镜空转与 blur-only 字节完全一致**（同 SHA-256，证明扩散一致性、唯一差异=位移）；高频网格背景下阈值 2 测得 **163 像素差异（0.16%）**，位移真实改变背景图形 | `phase3-s3-scale0-top.png`、`phase3-s2-grid-{on,off}.png`、`phase3-diff-grid-on-off.png` |
| S4 Edge 真浏览器 | 滚动负载 6s：**avg 60fps / min 50 / p95 60**，console 0 错误，折射链 `url("#sdf-lens") saturate(1.6)` | `phase3-edge-full.png`、phase3-results.json |
| S5 Firefox 降级 | 增强类未挂载 ✓、computed `backdrop-filter: blur(16px) saturate(1.6)` **无 url() 残留** ✓、SDF 滤镜节点未创建 ✓、console 0 错误 | `phase3-firefox-full.png` |
| S6 资源检查 | `filter#sdf-lens`×1、feImage×1、feDisplacementMap×1；连续缩放 10 次节点数不变（无泄漏/重复初始化）；重建耗时已记录（18.1→73.6ms，随视口宽度增大） | phase3-results.json `chromium.s6` |
| S8 背景矩阵 | 以正式站自身背景 + 运行时注入高频网格两组覆盖（实验室六背景矩阵已在 Phase 2.5 完成，正式站无背景切换功能，此处为适配口径） | `phase3-diff-gradient-on-off.png` 等 |
| 移动端模拟 | 390×844 + iPhone UA + 触屏：折射类未挂载 ✓、blur 12px 生效 ✓ | `phase3-mobile-full.png` |

**未测试（如实声明）**：Safari 桌面版、iPhone 真机（WebKit 下增强声明丢弃行为按规范推断 + Firefox 实测佐证，但未经真机验证）；真实触摸设备按压手感。

## 七、环境口径

- **真实浏览器**：Edge（headed，真实 GPU 合成）、Firefox（headed）——性能与降级结论以此为准
- **headless Chromium**：截图与 DOM 断言（渲染确定性高于 headed，适合像素对照）
- **模拟**：移动端为视口+UA+触屏模拟，非真机

## 八、已知限制

1. 正式站背景为低频渐变+光斑，折射观感非常微妙（实验室高频背景才能放大观察）——符合「透明、自然、不刻意」方向；想增强可调 `REFRACTION.strength`（main.js 顶部，当前 14px）或 `--glass-blur` 降档。
2. 折射位移图按 header 尺寸全量重算（~25 万像素，18–74ms），仅在尺寸变化时触发；极低配设备首次加载多一次计算。
3. `NAV_CONDENSE_ENABLED` 代码就绪但默认关闭（等待用户拍板）。
4. Safari/iPhone 未真机验证（见上）。
5. 迁移未提交：工作区为迁移后状态（patch 即回滚凭证）；提交需用户授权。

## 九、产物清单

- 代码：`index.html`（216 行）、`style.css`（~430 行）、`main.js`（~330 行）、`README.md`
- 截图：`prototype/screenshots/phase3-*.png` ×17（含三态整页、四态 header、网格对照、diff 图、三浏览器、移动端）
- 数据：`~/.workbuddy/tools/labtest/phase3-results.json`、`phase3-diff2.json`（测试台不进仓库）
- 备份：`WenJasper-backup-phase3/`（仓库外）+ `.workbuddy/snapshot/` 双写
