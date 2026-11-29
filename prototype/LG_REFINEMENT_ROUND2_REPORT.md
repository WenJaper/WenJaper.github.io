# Liquid Glass 光学质感精细化 · Round 2 报告

日期：2026-11-29 ｜ 基线 commit：`a3b1ea5`（推送后快照） ｜ 本轮 diff：`prototype/screenshots/lg2-refinement.patch`（151 行，仅 `main.js` / `style.css`）

## 1. 实际修改

| 文件 | 内容 |
|---|---|
| `style.css` | 导航玻璃恢复 tint/blur/sat（浅 0.10/12px/1.5、深 0.14/12px/1.4）；滤镜顺序改为 **blur → saturate → 位移**；新增 6 个独立边缘光影参数 + `::before`/`::after` 方向性光影；降级态同步 tint/sat |
| `main.js` | 位移场参数**零改动**（strength 14 / band 0.30 / γ2.20 / xGain 1.05 / yGain 1.00 / cornerGain 1.20）；`setupNavTextAdapt` 修复两处采样缺陷 |

契约偏离说明：契约 §1 写 tint 0.24/blur16/sat1.6，本轮按任务书降到 0.08–0.16/10–16/1.2–1.6。契约文件未改，建议后续契约变更时更新该条。

## 2. 关键参数与理由

| 参数 | 修改前 | 修改后 | 理由 |
|---|---|---|---|
| tint | 0（纯位移） | 浅 0.10 / 深 0.14 | 任务书 0.08–0.16；与文字适配 calc 相加，总上限 0.16/0.24 |
| blur | 无 | 12px | 任务书 10–16 中段；先柔化再折射 |
| saturate | 无 | 浅 1.5 / 深 1.4 | 背景经玻璃增饱和（iOS 特征） |
| 滤镜顺序 | 位移→blur | **blur→sat→位移** | 旧顺序下 14px 位移被 blur12 稀释，上下缘实测差异=0；反转让位移作用于柔化背景，形变保留 |
| 边缘光影 | 无 | top 0.30/0.16、bottom 0.16/0.22、left 0.10/0.06、right 0.08/0.12、TL 0.16/0.08、BR 0.12/0.16 | 左上受光/右下背光，gradient 整边衰减，6 参数独立可调 |
| adapt cap | 浅 0.16/深 0.24 | 浅 0.06/深 0.10（增量） | 静态 tint 已占 0.10/0.14，总量仍 ≤0.16/0.24 |

## 3. 四边折射证据（blur→sat→位移，对照 = 同 blur/sat 无位移，隔离中心矩形/边缘带 15.3px）

| 场景 | 上缘 | 中心 | 下缘 | 左缘 | 右缘 |
|---|---|---|---|---|---|
| 高对比色块+横带 | **37.1%** Δ25 | **0** | **41.9%** Δ43 | **41.1%** Δ43 | **37.8%** Δ41 |
| 黑白网格（相位校准） | 3.3% Δ12 | 0 | 0.03% | 0 | 22.2% Δ14 |

- 中心严格零位移（两场景 0 px 差异）。
- 色块四边全部真实位移；放大图确认黑带在上缘下弯、白带在下缘上弯、左缘色块边界弯折、圆角自然无断裂。
- 网格细线在 blur 12 下弥散，形变通道差 <8 为 **Web backdrop-filter 物理极限**，细线场景位移证据以色块场景为准（已如实标注）。
- 位移场参数未动——上下边缘改善来自滤镜顺序反转，不是加 Strength。

## 4. 浅深模式与页面验证（lg2-s4-results.json）

- 浅/深折射 active、控制台 0 错误；导航点击/主题切换/hash 正常；resize 后 rebuild 23.6ms 正常。
- 层级：stats/about/hero-visual/contact 四场景主题控件 elementFromPoint 全部 `self`，nav z=50。
- 文字适配（修复后）：浅 about 0.060、深 about 0.100；修复前恒 0（旧逻辑遇 `.stats` 非文字容器即 break、单字符数字 "0"/"1" 被长度门槛拒掉）。
- 移动端 390px：折射 suspended、blur(12)+tint、无横向溢出。
- Firefox：blur(12)+sat(1.5) blur-only 降级。Safari/iOS：NOT TESTED。
- reduced-motion：transition 1e-05s。

## 5. 验收矩阵

| 项 | 结果 |
|---|---|
| 修改前后对比（before=uiux-audit-*.png / after=lg2-s4-*-top.png） | PASS |
| 浅色/深色截图 | PASS |
| 网格+色块折射截图（lg2-s2c-*） | PASS（色块）/ 部分（网格细线物理极限） |
| 上/下/左/右缘+中心像素证明 | PASS |
| 边缘光影自然（lg2-s3-* 特写） | PASS |
| 导航文字可读性（含滚动态 adapt） | PASS |
| 层级/交互/resize/控制台 | PASS |
| 移动端 | PASS |
| reduced-motion | PASS |
| Firefox 降级 | PASS |
| Safari/iOS | NOT TESTED |
| GPU 每帧耗时 | NOT TESTED（未编造） |

## 6. 已知非本轮问题

主题控件 dock 后与统计卡在导航右侧视觉重叠（dock 布局问题，与玻璃无关，未动）。

## 7. 证据文件

截图 `prototype/screenshots/lg2-s1~s4-*.png`、像素数据 `lg2-s2c-results.json`、综合数据 `lg2-s4-results.json`、diff `lg2-refinement.patch`。
