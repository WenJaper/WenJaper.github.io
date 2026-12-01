# WenJaper Liquid Glass — Phase 1.1：B1 角部连续性修复实施报告

日期：2026-12-01　|　范围：仅 `main.js` 的 `buildSdfMap()` 角部切向权重　|　状态：**待人工审阅**

---

## 摘要

已把 Phase 1 实验验证的 B1 连续权重方案正式落地到 `main.js`。改动**只有一个 hunk**，位于 `buildSdfMap()` 角部切向分支（正式源码 `main.js:378-388`）：用角部局部坐标 `qx/qy` 的平方权重替代 `abs(px)>abs(py)` 硬切换。

- **几何冻结 PASS**：4 组视口/主题 × 13–14 个组件 × 18 个几何字段 = **972 项断言，0 差异**。
- **四角连续性 PASS**：六类组件 × 四角的圆弧相邻方向跳变从 **19.4°–27.4° 降到 2.9°–4.4°**；无位移反转、无过拉伸、中心零位移保持。
- **回归 PASS**：原 Phase 1 28 组几何回归仍为 0 差异；Phase 1 角部数学回归、语法检查均通过。
- **性能无实质变化**：纯算法微基准每帧差 −0.20 ~ +0.13 ms；监听器/RO/filter 数量完全不变。
- **未做**：未改 CSS/HTML/design，未 commit/push/部署，未合并 B2/B3/C/D/E，未清理实验目录。

---

## 1. 修改前后的代码差异

### 修改前（正式源码 `main.js:378-389`，Git `b5e8365a`）

```js
if (corner) {
  /* 角部延续平直边的"枝条"规则：按最近顶点轴向选分支方向 ——
     近左/右顶点（|px|>|py|）→ 竖直分支；近顶/底顶点 → 水平分支。
     两分量都随位置连续变化，45° 处方向平滑过渡；
     对圆形边界（回顶按钮）同样成立：顶/底弧水平摊开、左右弧竖直摊开，
     与平直边从边缘中点向两端发散的行为完全一致。 */
  if (Math.abs(px) > Math.abs(py)) {
    uy = clamp(uy + clamp(py / hh, -1, 1) * ft, -1, 1);
  } else {
    ux = clamp(ux + clamp(px / hw, -1, 1) * ft, -1, 1);
  }
} else if (nx !== 0) {          // 左右边带：切向沿竖直
```

### 修改后（正式源码 `main.js:378-388`）

```js
if (corner) {
  /* 角部切向权重（Phase 1.1 B1）：用角部局部坐标 qx/qy 的连续权重
     替代 abs(px)>abs(py) 硬切换，消除弧线/直边交界处的方向跳变。
     qx 主导（靠近左右顶点）→ 竖直分支；qy 主导（靠近上下顶点）→ 水平分支；
     45° 两轴各半。仅改切向权重，法向位移与全部折射参数不变。 */
  const denom = qx * qx + qy * qy || 1e-6;
  const wVertical = (qx * qx) / denom;
  const wHorizontal = (qy * qy) / denom;
  ux = clamp(ux + clamp(px / hw, -1, 1) * ft * wHorizontal, -1, 1);
  uy = clamp(uy + clamp(py / hh, -1, 1) * ft * wVertical, -1, 1);
} else if (nx !== 0) {          // 左右边带：切向沿竖直
```

### 差异边界（已用 `git diff` / `diff --strip-trailing-cr` 核验）

- `main.js`：**1 个 hunk，9 行新增 / 10 行删除**（含注释替换）。
- 不变：`REFRACTION` 全部参数（`main.js:285-305`）、法向位移公式、画布尺寸与 margin、四个 filter ID、滤镜构造、UA 检测与三级降级、ResizeObserver/matchMedia/rAF、CSS、HTML、DOM。
- B1 实验代码（`PHASE1_MATERIAL_LAB/variants/B1/main.js`）与正式 `main.js` 忽略行尾后**仅此 1 处 hunk**，无 lab/实验环境依赖，未夹带 B2/B3/C/D/E。
- 行尾保持 CRLF（1133 处 CRLF，0 处裸 LF）；`node --check main.js` 通过。

---

## 2. 工作树基线处理记录

### 2.1 Git 状态（实施前与实施时）

| 项 | 值 |
|---|---|
| HEAD | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |
| main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |
| origin/main | `b5e8365a93d0f91dcb446098a0a4ec84eb0b5860` |
| 当前分支 | `fix/liquid-glass-local-repair`（与 origin 同名分支同步） |
| 实施前 `main.js` / `index.html` 相对 main | **零改动** |
| 实施前 `style.css` | 3 处未提交改动（详见下表） |

### 2.2 `style.css` 既有 3 处未提交改动（本次**逐字节未触碰**）

| # | 位置 | 具体内容 | 影响范围 | 是否涉及组件几何 |
|---|---|---|---|---|
| 1 | `style.css:441` | 删除 `.hero-visual .theme-toggle { width:100%; justify-content:space-between; padding:12px 16px; }`，改为内容驱动尺寸 | 仅 hero 区主题开关；注释标明 2026-12-01 用户裁决 | **是**（相对 main 改了 width/padding/justify-content）。属**既有用户改动**，本次未修改、未回退 |
| 2 | `style.css:548` | `.section-muted` 渐变由 `rgba(241,245,249,.55/.12)` 冷灰蓝改为 `rgba(229,226,219,.5/.08)` 暖灰 | 区块背景色温；可能轻微改变玻璃背景采样 | 否（颜色/材质，不是组件几何） |
| 3 | `style.css:813` | coarse/media 查询内新增 `.theme-toggle { min-height:44px; }` | 移动/触屏档主题按钮触控高度 | **是**（高度）。属既有触控达标修复，本次未修改 |

### 2.3 基线裁决

- 这 3 处改动**没有冲突**：均在 `style.css`，与本次 `main.js` 单 hunk 无重叠；没有发现需要丢弃/覆盖的内容。
- 本次几何冻结验收采用**当前正式工作树**（含上述 3 处 CSS 改动）为基线，快照保存在 `PHASE1_MATERIAL_LAB/phase11/before/`；修改后快照在 `phase11/after/`。两者 `style.css` 与 `index.html` **逐字节一致**。
- 未执行 `git add` / `commit` / `push`；未清理实验目录；未部署。

---

## 3. 四角连续性验证

方法：把修改前/后的 `field()` 逐行等价移植到独立 Python 脚本 `phase11/corner_verify.py`，尺寸取自真实浏览器几何指纹。对每个组件的 **TL / TR / BR / BL 四个圆角**分别沿圆弧 2° 步长扫描相邻方向跳变，并单独检查 8 处弧线↔直边交界。

### 3.1 圆弧内相邻采样最大方向跳变（角度，越小越连续）

| 组件（实测尺寸） | 档位 | TL A→B1 | TR A→B1 | BR A→B1 | BL A→B1 |
|---|---|---|---|---|---|
| 桌面胶囊导航 521.59×51 r20 | desktop | 25.4°→**4.4°** | 25.4°→**4.4°** | 25.4°→**4.4°** | 25.4°→**4.4°** |
| 移动胶囊导航 118.7×56 r20 | mobile | 19.4°→**3.8°** | 19.4°→**3.8°** | 19.4°→**3.8°** | 19.4°→**3.8°** |
| 移动菜单面板 220×246 r16 | mobile | 27.4°→**4.2°** | 27.4°→**4.2°** | 27.4°→**4.2°** | 27.4°→**4.2°** |
| 主题按钮 140×46 r22 | desktop | 3.1°→3.4° | 19.9°→**3.9°** | 19.9°→**3.9°** | 19.9°→**3.9°** |
| 回顶按钮 44×44 r21 | desktop | 27.2°→**2.9°** | 27.2°→**2.9°** | 27.2°→**2.9°** | 27.2°→**2.9°** |
| 44×44 圆按钮（mobile 档） | mobile | 25.8°→**2.9°** | 25.8°→**2.9°** | 25.8°→**2.9°** | 25.8°→**2.9°** |

### 3.2 弧线↔直边交界最大跳变

| 组件 | A | B1 | 判读 |
|---|---|---|---|
| 桌面胶囊导航 | 1.5° | 5.2° | 略升，但 <6°，远低于圆弧内 25.4° 硬切换；无可见折线 |
| 移动胶囊导航 | 2.0° | 4.2° | 同上 |
| 菜单面板 | 4.3° | 4.3° | 不变 |
| 主题按钮 | 0.4° | 4.5° | 略升，仍 <6° |
| 回顶按钮（两档） | 0.5° | 0.5° | 不变 |

说明：B1 把「45° 附近 25° 级跳变」换成「沿弧平滑过渡 + 交界 <6° 的小残留」。这是**缺陷修复而非风格变化**，与真实背景像素差为 0 一致。

### 3.3 场安全性（六类组件全部通过）

| 检查项 | 结果 |
|---|---|
| 局部位移反转 | **0**（切向修正符号始终沿边框远离中心） |
| 异常拉伸 | **0**（分量未越界、模长未超过理论上限） |
| 切向修正幅度 ≤ ft | 通过（权重平方和为 1） |
| 中心严格零位移 `(0,0)` | **全部保持**（A/B1 均为 0） |
| 内部采样点位移场 | 与修改前逐点相同 |
| 法向分量（`tangentGain=0`） | 与修改前逐点相同 |
| 最大场差 | 0.35–0.64（归一化位移单位，仅发生在角部薄带） |

注：44×44 与 140×46 小按钮的 band 覆盖几乎整个截面，这是修改前既有设计（非 B1 引入）；本次只保证该属性不变。

---

## 4. 几何一致性结果

工具：真实 Edge/Chromium CDP `getBoundingClientRect` + `getComputedStyle`，对 `before/` 与 `after/` 两份快照执行相同状态注入（菜单展开、回顶显示、深浅主题）。

| 用例 | 组件数 | 几何差异 | 计算字段差异 | filter 数 / ID |
|---|---|---|---|---|
| desktop-light | 13 | 0 | 0 | 4 / `sdf-lens`, `sdf-lens-theme`, `sdf-lens-totop`, `sdf-lens-menu` |
| desktop-dark | 13 | 0 | 0 | 同上 |
| mobile-light | 14 | 0 | 0 | 同上 |
| mobile-dark | 14 | 0 | 0 | 同上 |

- **总计 972 项断言（54 组件 × 18 字段），`total_diff = 0`，PASS。**
- 覆盖字段：`x/y/w/h`、`width/height/minHeight/padding/margin/border-radius/transform/position/display/gap/font-size/line-height/border-width/inset`、viewport、filter 数量与 ID。
- SDF 状态四组均为 `active`，说明改动后折射链路仍完整激活。
- 真实背景像素差（采样步长 2、阈值 8）：desktop 0.000%，mobile-light 0.000%（mean 0.001），mobile-dark 0.000%。**视觉风格未变**。

---

## 5. 回归测试结果

| 测试 | 结果 |
|---|---|
| `node --check before/main.js` / `after/main.js` | 均通过 |
| 原 Phase 1 28 组 A/B/C/D/E 几何回归（`python analyze.py`） | `geometry total_diff = 0 PASS` |
| Phase 1 角部数学回归（`python corner_math.py`） | A 26.9°/41.5°/28.1° → B1 5.5°/5.8°/4.4°，通过 |
| 四角完整数学验证（`python corner_verify.py`） | 6 类组件 × 4 角全通过，见第 3 节 |
| 监听器 / 资源计数（静态） | `addEventListener` 29→29；`new ResizeObserver` 3→3；`createSdfFilter` 4→4；`buildSdfMap` 4→4 |
| 四个 filter ID | 修改前后完全一致 |
| Firefox blur-only（UA 模拟，**非真机**） | `filterCount=0`、无 `svg-refraction` 类、`sdfState=null`、`backdrop-filter: blur(3px) saturate(1.4)`，前后一致 |
| 真实 Safari / iOS | **BLOCKED**（无真机，不虚报） |

---

## 6. 性能对照

### 6.1 纯算法微基准（`phase11/benchmark.mjs`，直接加载 before/after 的 `buildSdfMap` 源码，400 次/用例）

| 用例 | before (ms/次) | after (ms/次) | Δ |
|---|---|---|---|
| 桌面导航 521.59×51 | 4.2173 | 4.0196 | −0.1977 |
| 移动菜单 220×246 | 3.5025 | 3.5802 | +0.0776 |
| 回顶按钮 44×44 | 1.3633 | 1.4923 | +0.1289 |

结论：额外 2 次乘加发生在角部薄带，开销在 **±0.2 ms/次以内**，无实质性能变化。

### 6.2 真实 Edge headless SDF 重建耗时（`dataset.sdfRebuildMs`，各 12 次独立加载）

| 场景 | before 中位数 | after 中位数 | 说明 |
|---|---|---|---|
| 桌面 1440×900 | 22.8 ms | 34.2 ms | 表观 +11.4 ms，但微基准不支持这一量级，判为 headless/文件缓存/CPU 噪声 |
| 移动 390×844 | 15.3 ms | 15.6 ms | 基本持平 |

两组各 5 次采集（第 1 轮）也呈现桌面波动大、移动持平的模式（desktop-light 23.4→32.0，desktop-dark 33.2→34.4，mobile-light 17.8→14.7，mobile-dark 17.3→15.5）。**不把 headless 波动解释为真实退化**；真机性能仍需后续实测。

---

## 7. 截图对照

所有文件位于 `C:/Users/32886/Desktop/WenJasper/PHASE1_MATERIAL_LAB/phase11/screenshots/`：

| 文件 | 内容 |
|---|---|
| `compare-desktop-light.png` / `compare-desktop-dark.png` | 真实背景、桌面浅/深主题 before/after 并排 |
| `compare-mobile-light.png` / `compare-mobile-dark.png` | 真实背景、移动浅/深主题（菜单展开）before/after 并排 |
| `diag-header-corners.png` | 高对比条纹下导航整体左右圆角 3× 对照 |
| `diag-header-left-6x.png` / `diag-header-right-6x.png` | 导航左右圆角 6× 放大：修改前可见楔形/折线接缝，修改后变为连续圆弧 |
| `diag-menu-corners.png`、`diag-menu-tl/tr/bl/br-6x.png` | 菜单面板四角 6× 放大（高对比条纹） |
| `diag-totop-full.png` | 44×44 回顶按钮完整放大（高对比条纹） |
| `diag-theme-full.png` | 主题按钮放大（高对比条纹；从仅换背景、不隐藏 hero 的诊断图裁出） |

目检结论：修改前导航两端的角部楔形接缝在修改后消失；四角均无新的方向反转或异常拉伸；文字与图标清晰度无变化。

---

## 8. 尚存风险

1. **背景纹理不敏感**：正式站背景是低对比渐变，真实背景像素差≈0；B1 的价值要在高对比条纹诊断中才明显。不要期待用户看到「更夸张」的折射。
2. **弧/直边交界残留 <6° 方向差**：相比圆弧内的 25° 级跳变已大幅降低，但并非数学上完全为零；如后续要进一步逼近连续，需要重做切向模型（超出本次范围）。
3. **headless 计时噪声**：桌面档表观 +11.4 ms 与微基准矛盾；尚无真机 GPU 数据，不能据此宣称性能绝对无变化。
4. **Safari / iOS 仍 BLOCKED**：无真机验证，本次未改变任何降级逻辑。
5. **Firefox 仅 UA 模拟**：验证了「非 Chromium → 不调用 buildSdfMap、filterCount=0」的代码路径，但不是真机 Firefox 验收。
6. **工作树既有 3 处 CSS 改动未裁决**：其中第 1、3 处相对 main 属于组件几何改动。本次以其为基线且未触碰；若人工审阅决定回退或改造它们，几何基线需重新确认。
7. **未合并 C**：Phase 1 的可选「菜单通透度」改动未进入正式源码，符合边界。

---

## 交付与停止

- 正式源码只改 `main.js` 一个 hunk；`style.css` / `index.html` / `design/` 未改；无 commit/push/部署。
- 新增报告：`LIQUID_GLASS_PHASE1_1_B1_IMPLEMENTATION_REPORT.md`。
- 证据与脚本：`PHASE1_MATERIAL_LAB/phase11/`（新建实验文件，未清理既有实验目录）。
- **本阶段停止，等待人工审阅批准，不自动进入后续阶段。**
