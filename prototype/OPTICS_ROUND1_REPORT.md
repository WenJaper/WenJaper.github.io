# Liquid Glass 光学材质研究 · 第一轮（V0 / V1）

> 状态：Round 1 原始结论保留；**Round 1b 反馈修正已完成并提交**（见 §9）。
> 仅改 `prototype/` 下光学实验文件与截图/报告；未修改 `index.html` / `main.js` / `style.css` / `PROJECT_DESIGN_CONTRACT.md`，未部署。
> 验收核心：背景是否真的被位移 → 反馈后收敛为「只有圆边/边框纯位移，胶囊透明，文字场景低上限自适应底色」。

---

## 1. apple-design 实读证据（不是 README / 搜索摘要）

- 仓库：`dickwu/apple-design-skill`
- 克隆位置：`C:/Users/32886/AppData/Local/Temp/wenjasper-apple-design-research`（临时研究目录，未复制进网站，未作为 npm 依赖）
- **commit SHA：`ab027f02f51572fcf494cbc182dd26b888a1d2bd`**（`2026-11-27 11:55:56 -0500`，`docs: add the MIT License`）
- 实读文件（10 个，按 `SKILL.md › Always load / Load by what is on screen` 选集）：

| 文件 | 本轮采用的原文要点 |
|---|---|
| `SKILL.md` | `Working rules`: "Numbers, not adjectives."；`Review process › Step 1`: 先说明 artifact 能证明什么、不能证明什么 |
| `references/hig/liquid-glass.md` | `The two layers`: 玻璃只属于功能层；`Cross-platform translation`: "Adaptive appearance. Sample the luminance beneath the surface and switch label colors between dark and light."；`Review checklist` 第 5 项：Reduce Transparency / Increase Contrast / Reduce Motion 都要有答案 |
| `references/hig/materials.md` | `Liquid Glass`: 只对重要功能元素使用；`clear` 变体只用于富媒体背景；亮度不足时考虑 35% 暗化层 |
| `references/hig/color.md` | `Liquid Glass color`: "Liquid Glass has no inherent color, and instead takes on colors from the content directly behind it."；标签优先单色 |
| `references/hig/dark-mode.md` | `Dark Mode colors`: 深色不是浅色的简单反相；两套外观都要实测 |
| `references/hig/motion.md` | `Best practices`: "Make motion optional."；反馈要短、可取消 |
| `references/hig/accessibility.md` | `Vision`: 小字 4.5:1；`Cognitive`: 减少自动与重复动画 |
| `references/hig/layout.md` | `Visual hierarchy`: "Differentiate controls from content."；不要用半透明底色替代材质 |
| `references/code-audit.md` | `Liquid Glass in code`: CSS `backdrop-filter` 仿玻璃同样适用上述规则；搜索后必须打开文件确认 |
| `references/cross-platform.md` | Web 映射：`Liquid Glass → backdrop-filter`；语义色 → CSS 自定义属性；尺寸类 → 媒体/容器查询 |

**结论（重要）**：apple-design 是审查与原则技能，不是折射引擎。它明确把 Web 实现限定为「近似」，并要求把
「采样背景亮度」和「CSS 渐变模拟」区分开——这正是本轮 V2 必须先解决的问题。它不提供任何可直接执行的
SDF / 位移图算法，因此折射只能用 Web 图形技术实现。

---

## 2. 现状审计（动手前只读）

| 项 | 实测位置 | 当前值 |
|---|---|---|
| 基线玻璃 | `style.css:113-122` | tint 0.24 / blur 16px / saturate 1.6 |
| 折射类 | `style.css:128-131` | `backdrop-filter: url(#sdf-lens) saturate(1.6)` |
| SDF 参数 | `main.js:177-182` | strength 10、band 24% min 边、角部 ×1.15、margin 48 |
| 位移图 | `main.js:215-263` | 圆角矩形 SDF + smoothstep，向玻璃内部采样 |
| 边界 | `PROJECT_DESIGN_CONTRACT.md §2` | 导航唯一折射件；移动端关闭；非 Chromium 保持 blur-only |
| 旧提案缺陷 | `prototype/material-lab.html:27-89` | A/B/C 三版只改渐变、tint、棱线，**没有复刻折射层**，与用户批评一致 |
| Git | 起始状态 | `M index.html / main.js / style.css`（本轮前已存在），分支 `fix/liquid-glass-local-repair`；本轮未触碰 |

**信息分类**：用户明确要求=实读仓库、只改 prototype、先 V0/V1、等审查；历史约束=契约红线与既有降级；
合理推断=先沿用现有 SVG/SDF 机制而不引 Three.js；未知=位移在真实浏览器里是否可观察（本轮实测）。

---

## 3. 实验方案（技术上只做了一次有依据的选择）

| 决策 | 判断 | 理由 |
|---|---|---|
| 沿用 `feDisplacementMap` + canvas 生成位移图 | Adapt | 现网已有同类机制；先用既有技术证明能力，符合「不为高级效果直接引库」 |
| 非线性曲面 SDF（V1） | Adapt | `t^γ` 把位移集中到边缘、中心近零；X/Y 增益不同；角部增益 `1.30`；band 由 24% → 55% min 边 |
| WebGL / Three.js | Reject | 目标只需 2D 背景位移；成本/收益失衡，且违反数量纪律 |
| 环境像素采样 | 部分可行 | canvas 场景可 `getImageData`；站点 CSS 渐变/SVG 背景**没有** Web API 可读取 backdrop 像素；不拿 IO 切色冒充反射 |
| 增设「纯位移验证」开关 | 采纳 | 关掉模糊、色偏、tint 差异后，两版唯一差别就是位移场，避免「只是更亮」误判 |

**V0**：现网基线（blur 16 / tint 0.24 / sat 1.6 / 顶光渐变），无 SDF。
**V1**：同一导航几何与背景；`strength 16px`（scale 32）、band 31px、`γ1.70`、`xGain 1.25` / `yGain 0.72`、
角部 `×1.30`、margin 64；常规模式扩散降到 **8px**（实验值，偏离契约基线 16px，需审批），
纯位移模式扩散 0。

---

## 4. 真实浏览器证据（E3 截图 + E4 目检）

- 服务：`http://127.0.0.1:8091/material-lab-optics.html`（本地 HTTP，非 file://）
- Chromium 1440×900，24 张同尺寸截图：`prototype/screenshots/optics-r1-*.png`
  - 4 场景（网格 / 细文字 / 高对比色块 / 站点原始背景）× 2 主题 × 2 版本 = 16 张常规模式
  - 网格 / 细文字 × 2 主题 × 2 版本 = 8 张纯位移验证模式
  - 另含 1366×850 resize、390×844 移动端、Firefox V1、2× 放大裁切图
- 原始数据：`prototype/screenshots/optics-r1-results.json`、`optics-r1-line-shift.json`

### 4.1 背景真的位移了吗？——是（但只在边缘带，常规模式偏弱）

纯位移模式下，两版 tint / 边框 / 扩散完全一致，唯一差别为滤镜：

| 测量 | V0 | V1 | 证据等级 |
|---|---|---|---|
| 网格导航区像素差异 | 基准 | 1343 / 22086 = **6.08%** 像素通道差 >25，最大通道差 214 | E2 + E3 |
| 细文字导航区像素差异 | 基准 | 2047 / 21624 = **9.47%** | E2 + E3 |
| 底部扫描线（y=231）深色网格线 | x=528…912，共 17 条 | x=552…888，共 15 条；最外侧两条离开原位置 | E2 + E3 |
| 放大目检 | 竖线笔直穿过胶囊 | 左右边缘出现向外弯曲的线条/线条压缩，中心区保持笔直 | **E4** |

细文字场景：导航覆盖区的背景文字在边缘出现弯折与局部重叠，**未见大面积撕裂**；导航自身文字保持清晰。
这说明位移是真实背景采样位移，不是「更亮的模糊」。

**限制（必须如实说）**：位移集中在约 31px 的边缘带，中心刻意近零；最外侧网格线被推到胶囊边界附近，
在截图里表现为「线条消失/贴边弯曲」，不如连续透镜折射理想。常规模式即使把扩散降到 8px，
在普通网格上仍不显眼——肉眼明显的变化主要出现在高对比色块场景。

### 4.2 不是什么

- 不是环境反射：V0/V1 没有 Fresnel、方向性高光或背景色驱动的反射（V2 才做）。
- 不是厚度实现：没有中心/边缘透光差与内部衰减（V3 才做）。
- 站点原始背景的「环境采样」标记为不可用：CSS 渐变 + SVG 无法被 JS 读取像素；读数面板明确写出该限制。

### 4.3 兼容性 / 交互 / 降级

| 项 | 结果 | 等级 |
|---|---|---|
| Chromium 控制台 | 无 error / warning | E2 |
| Firefox 1440×900 | 页面正常渲染，`computed backdropFilter = url("#optics-lens") saturate(1.6)`，无 JS 错误；**视觉位移未做像素定量**，截图仅见模糊 | E3，定量 UNTESTED |
| Safari / iOS | **UNTESTED**（Windows 环境，无 Safari） | — |
| resize | ResizeObserver 重建位移图；1366×850 与 390×844 均正常，移动端横向溢出 0 | E2 + E3 |
| 主题切换 | 浅/深各 4 场景全部截图，切换无错误 | E2 + E3 |
| `prefers-reduced-motion: reduce` | `body transition-duration = 0s`；V0/V1 无动画可降 | E2 |
| 键盘焦点 | Tab 可达版本按钮，`outline-style: auto` | E2 |
| 可读性风险 | 高对比色块下次级链接文字与亮黄/绿背景对比不足，低于 4.5:1 目标（`accessibility.md › Vision`）；留待 V2 自适应标签色处理 | E4 |

---

## 5. 性能与资源（实测，未美化）

| 指标 | 实测 |
|---|---|
| 位移图尺寸 | 541×186 px（桌面导航 413×58 + margin 64） |
| 位移图生成 | 29.1–31.9 ms/次（桌面）；22 ms（移动端 375×220）；仅 resize 时触发，非每帧 |
| 位移图体积 | 35.2 KB base64（36026 字符） |
| 滤镜区域 | `-64, -64, 541, 186` px |
| 环境像素采样 | 0.4–1.1 ms/次（canvas 场景，state 切换时执行） |
| rAF 帧间隔中位数 | 16.7 ms（**仅参考**，不等于滤镜合成成本） |
| CDP 12 次场景/主题/版本切换合计 | TaskDuration +117.1 ms；RecalcStyle +44.6 ms；Layout +4.1 ms；Script +0 ms |
| 每帧 GPU 合成耗时 | **UNTESTED**：当前工具链无可直接读取的每帧 GPU 计时，未编造数字 |

---

## 6. 八问逐项回答（本轮只覆盖 V0/V1）

1. **背景是否真正发生位移？** 是。纯位移模式 E3+E4 证实边缘弯折，像素差 6.08% / 9.47%。
2. **是否具有曲面厚度？** 只有边缘位移梯度，尚无厚度/透光差（V3）。
3. **边缘是否有自然光线变化？** V1 无专门光照模型；顶光仍是 V0 的静态渐变（V2）。
4. **环境反射是否与背景协调？** 未实现；已验证 canvas 场景可真实读像素，站点场景受限，见 §4.2。
5. **深色模式是否有独立光学表现？** 仅色彩 token 切换，位移场与浅色相同；独立光学表现待 V2/V3。
6. **导航文字是否保持清晰？** 网格/站点背景清晰；高对比色块上次级链接对比不足，需处理。
7. **比 V0 有明显且合理的提升？** 纯位移验证下「有且可证明」；常规模式下「提升有限」，未达显著。
8. **是否值得进入正式网站？** **暂不**。扩散 8px 偏离契约、边缘线条贴边、环境反射与厚度未做，且需先过审查。

---

## 7. 推荐与下一步

- **推荐**：V1 作为「真实折射可行」的技术验证保留在实验室；**不建议现在移植**。
- 用户反馈后 V2/V3 已取消：只保留纯位移方向，不引入环境反射、厚度或色散；见 §9。
- 现网正式站未改动；任何移植都必须先按契约 §「变更流程」显式批准。

## 8. 变更清单与回滚

- 新增：`prototype/material-lab-optics.html`、`material-lab-optics.css`、`material-lab-optics.js`
- 新增证据：`prototype/screenshots/optics-r1-*.png`（29 张）、`optics-r1-results.json`、`optics-r1-line-shift.json`、`optics-r1-new-files.patch`
- 测试脚本（工作区外）：`C:/Users/32886/.workbuddy/tools/labtest/optics-round1-test.js`、`optics-round1-measure.js`
- 回滚：删除上述新增文件即可；`git status` 中 `M index.html / main.js / style.css` 为本轮前既有改动，本轮未修改。
- diff：`prototype/screenshots/optics-r1-new-files.patch`（637 行，三个新文件的完整内容）。

---

# 9. Round 1b · 用户反馈修正（本轮最终状态）

## 9.1 反馈与对应改动

| 用户反馈 | 实现 |
|---|---|
| 只需要纯位移 | V1 移除 `feGaussianBlur`、`saturate`、tint 常驻层；滤镜链只剩 `feImage + feDisplacementMap` |
| 栏目保持透明，只在圆边和边框折射底图 | V1 `background` 由自适应 alpha 驱动（无文字时 ≈0）、`border:0`、`box-shadow:none`、`::before:none`；SDF 带收窄到 17px、指数 γ2.20，中心区完全不采样 |
| 选中项底色略深、磨砂稍强、不加描边 | 选中项 `rgba(15,23,42,0.12)` / 深色 `rgba(0,0,0,0.32)` + `backdrop-filter: blur(5px)`，`border:0`、`box-shadow:none` |
| 经过文字内容时适当降低透明度（保持折射可行） | 只作用于 V1 文字场景：canvas 像素密度驱动底色 alpha，浅色上限 **0.16**、深色上限 **0.24**；不改 `backdrop-filter`，并提升链接文字色保证可读 |
| 环境反射 / 厚度 / 色散 | 按反馈取消 V2/V3，不再实现 |

V1 最终参数：`margin 48`、`strength 14px`（scale 28）、`bandRatio 0.30`（实际 17px）、`γ2.20`、`bulge 0.06`、
`xGain 1.15` / `yGain 0.55`、`cornerGain 1.28`。V0 保持现网基线不动。

## 9.2 真正只折射边缘的证据（E2 + E3 + E4）

取证时冻结文字滚动、隐藏导航内容，避免把内容差异或滚动误算为折射。垂直中段的水平剖面统计：

| 区域 | 差异像素 / 总像素 | 比例 | 最大通道差 |
|---|---|---|---|
| 左缘 18% | 21 / 1258 | **1.67%** | 134 |
| 中心 64% | **0 / 4437** | **0%** | 9 |
| 右缘 18% | 176 / 1258 | **13.99%** | 148 |
| 整个剖面 | 197 / 6953 | 2.83% | 148 |
| 细文字场景（全导航区） | 805 / 21624 | **3.72%** | — |

**中心零差异**是关键：证明位移场确实只在边框/圆角附近生效，而不是给整块玻璃加亮或加模糊。
左右不对称来自网格线相位与角部增益，不是中心泄漏。E4 目检：左圆角附近一条网格线形成局部弯折/放大环，
右缘可见线条贴边弯曲；中心线条保持笔直。

计算样式断言：V1 导航 `borderTopWidth 0px`、`boxShadow none`、`::before display none`、
`backdropFilter url("#optics-lens")`（无 `saturate`）；选中项 `border 0`、`shadow none`、`
background rgba(15,23,42,0.12)`、`backdropFilter blur(5px)`。无描边、无阴影、无常驻 tint。

## 9.3 文字自适应实测

| 场景 | 结果 |
|---|---|
| 浅色文字场景 | alpha 采样达到上限 **0.16**；截图瞬间因段落间隙回落到 0.040，读数随滚动变化 |
| 深色文字场景 | alpha **0.190–0.201**，上限 0.24，未触及上限 |
| 网格场景 | alpha ≈0.002（衰减残差），视为透明 |
| 站点 CSS 背景 | alpha ≈0.002，`env.available:false`；如实标记不可用，不用 IntersectionObserver 切色冒充 |
| `prefers-reduced-motion` | 文字不自动滚动（scrollBefore=scrollAfter=0），静态适配 alpha 仍为 0.16 |

自适应只改变元素底色 alpha，**没有**改变位移图或滤镜；折射始终可行。浅色截图使用 `color: var(--ui-ink)` 提升链接对比。

## 9.4 性能与兼容（实测）

- 位移图 507×152，生成 **21.9ms**（仅 resize），base64 **23.8KB**；滤镜区域 `-48,-48,507,152`。
- 环境像素采样 0.7ms；CDP 12 次切换：TaskDuration +116.3ms、RecalcStyle +41ms、Layout +3.2ms、Script +2.3ms。
- rAF 帧间隔中位 16.7ms（仅参考）；每帧 GPU 合成耗时仍 **UNTESTED**。
- 移动端 390×844：导航修正为单行 **332×40**，横向溢出 0，文字可读；实验室未做移动折射降级，正式站契约仍要求关闭。
- Firefox：无 JS 错误，`backdropFilter = url("#optics-lens")`，仅截图无像素定量；Safari/iOS **UNTESTED**。
- 控制台 error/warning：0。

## 9.5 E4 目检与限制

- 已查看：网格 V0/V1、对比模式 V1、文字浅/深自适应、高对比色块、站点深色、移动端，共 8 张关键截图。
- 透明胶囊与网格背景融为一体；选中项略深且无描边；文字可读；圆边/边框处的底图弯折可见。
- 限制：左圆角局部弯光略呈「环状放大」，不如连续透镜自然；右缘强于左缘；高对比色块下次级链接对比仍不足；
  站点 CSS 背景无法读取像素，因此「经过文字降低透明度」在真实站点不能靠采样实现，需要内容侧信号，尚未设计。
- 本轮仍未移植正式网站、未改契约、未 push / 部署。

## 9.6 新增证据与提交

- 截图：`prototype/screenshots/optics-r1b-*.png`（29 张），原始数据 `optics-r1b-results.json`。
- 测试脚本（工作区外）：`C:/Users/32886/.workbuddy/tools/labtest/optics-round1b-test.js`。
- 改动文件：`prototype/material-lab-optics.html`、`material-lab-optics.css`、`material-lab-optics.js`、本报告与截图。
- 提交：仅暂存并提交 prototype 光学实验相关文件，commit message `prototype: refine liquid glass to edge-only pure displacement`；SHA 见 `git log`。
- 回滚：撤销该提交即可；`index.html` / `main.js` / `style.css` 的本轮前既有改动未被触碰。

---

# 10. Round 2 · Step 1：上下边缘折射修复

## 10.1 Step 0 Git 基线（执行前核对）

- 分支：`fix/liquid-glass-local-repair`；HEAD / Round 1b：`c37ace5f91893e8b984cee5c7a7eaa9a43600f7f`
- 上游：`origin/fix/liquid-glass-contract-2026-11-29`，**ahead 1 / behind 0**
- 工作区：不干净。`index.html` / `main.js` / `style.css` 有本轮前既有改动（+202 / -48），大量未跟踪文件；暂存区为空。
- 处理：这些改动全部保留；本步只改 `prototype/material-lab-optics.js`，不混入正式站提交。8091 服务被用户取消，未重启/重试；改用新端口 **8092**。

## 10.2 根因与修复

检查项与结论：

- `feDisplacementMap`：`in=SourceGraphic`、`in2=map`、`scale=28`、R/G 通道、margin 48 —— 配置正确，不是越界黑边。
- SDF 距离场与 padding：四边对称，中心 `dist < -band` 时 `ux=uy=0` —— 正确。
- **根因 1**：`xGain 1.15` / `yGain 0.55`，Y 方向最大位移只有 X 的一半（约 7.7px vs 14px），上下边天然偏弱。
- **根因 2**：原色块测试夹具在导航高度内是纵向纯色，没有横向高对比特征，无法暴露 Y 位移；不是渲染失效。

修复（未提高 `strength`，仍为 14px）：

| 参数 | Round 1b | Step 1 |
|---|---|---|
| `xGain` | 1.15 | **1.05** |
| `yGain` | 0.55 | **1.00** |
| `cornerGain` | 1.28 | **1.20** |
| `strength` / `band` / `γ` | 14 / 17px / 2.20 | 不变 |

同时在色块测试夹具中加入两条横向高对比带（stage y=18、y=64），四版本共用，只用于让上下位移可观察。

## 10.3 六剖面真实测量（隔离导航内容与滚动）

水平剖面的 X 取胶囊中段 39%–62%，垂直剖面的 Y 取中段 45%–55%，避免四边互相污染。数据为 V0/V1 纯位移对比模式：

| 场景 | 上缘比例 / 最大通道差 | 中心比例 | 下缘比例 / 最大通道差 | 左缘 | 右缘 |
|---|---|---|---|---|---|
| 网格·浅 | **7.98% / 193** | **0%** | 0%（见下注） | 0% | **5.37% / 148** |
| 网格·深 | **8.16% / 183** | **0%** | 0% | 0% | **5.37% / 134** |
| 色块·浅 | **33.33% / 153** | **0%** | **25.00% / 153** | 0% | 0% |
| 色块·深 | **33.33% / 212** | **0%** | **25.00% / 212** | 0% | 0% |

- 色块夹具的横带同时贴近上下边界，**上下均为 25%–33%，中心恒为 0**，证明四边均衡且中心透明。
- 网格下缘为 0 是测量位置问题：24px 网格线恰好落在 nav 下边界（stage y≈72，nav 下缘≈72.6），位移后离开所取带内；色块夹具已补足下缘证明。
- 网格左缘为 0 同样是竖线相位落在中段剖面之外；右缘 5.37% 且最大通道差 148，E4 目检可见弯折。
- 控制台 error/warning：0。

## 10.4 截图与 diff

- 网格 V0/V1、色块 V0/V1（浅/深，常规 + 对比模式）：`prototype/screenshots/optics-r2-s1-*.png`
- 四边裁切：`optics-r2-s1-blocks-{top,bottom,left,right}-edge.png`、`optics-r2-s1-grid-{top,bottom,left,right}-edge.png`
- 原始指标：`prototype/screenshots/optics-r2-s1-results.json`
- 代码 diff：`prototype/screenshots/optics-r2-s1-step1.patch`（31 行，仅 `material-lab-optics.js`，+9/-4）
- 本地 HTTP：**http://127.0.0.1:8092/material-lab-optics.html**

## 10.5 结论与本步边界

PASS：中心仍零位移；上下边缘在受控夹具下均有真实背景位移且对称；无黑边/断裂；文字未因导航自身位移变形；纯位移模式保留。

按增量纪律，**本步暂不进入 Step 2**；等待对上下边缘证据的审查后再实现区块切换光学增强。本步未提交、未推送、未改正式站。
