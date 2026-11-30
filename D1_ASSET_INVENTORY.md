# D1_ASSET_INVENTORY.md — 仓库资产只读盘点报告（Phase 0 · D1）

盘点日期：2026-11-30（第三轮 Phase 0 修订，基于 HEAD = `8fa8049`）。

**盘点性质（D1 最终裁决，用户 2026-11-30 指令）**：

> 先完整盘点，不删除、不迁移。本轮只做资产审计，不执行任何资产处理。

本报告 100% 只读产出：未删除、未移动任何文件，未修改 Git 历史，未执行 filter-repo / 强制推送，未改变 GitHub Pages 发布内容。本地统计指标的复现命令见文末附录；线上 URL 可按列出的地址重新测试；Pages 部署配置需在 GitHub Pages 设置中核对。不同结论的验证方式与范围见各章节说明。

---

## 1. 盘点方法与工具（全部只读）

| 手段 | 用途 |
|---|---|
| `git status --porcelain` | 工作区状态（盘点启动时 4 个 Phase 0 MD 为未跟踪态，随本报告与契约草案产出增至 6 个，口径见 §2 表） |
| `git log --oneline` / `--diff-filter=A` | 提交时间线与资产首次入库记录 |
| `git ls-files` / `git ls-files -s` | 跟踪文件清单、blob 哈希（识别内容重复） |
| `git count-objects -vH` | 对象库总量与打包状态 |
| `git rev-list --objects --all` + `git cat-file --batch-check` | 历史全部 blob 按大小排序、按路径汇总 |
| `git ls-tree -r HEAD` | 当前 HEAD 文件树 |
| `du` / `find` / `wc -l` | 文件系统体积与数量统计 |
| `grep` | 正式站文件与报告 MD 的资产引用 |
| `curl -s -o /dev/null -w "%{http_code}"` | **GitHub Pages 线上可达性实测**（本环境直连成功） |

无任何写操作脚本。

---

## 2. 总量统计（✅ 2026-11-30 实测）

**单位与统计对象说明**：本报告所有"MB"均指 **MiB（1024 进制）**，与 `du`/`git count-objects -vH` 输出口径一致。三个相近数字的统计对象不同：**工作树/目录大小** = `du` 磁盘占用；**`.git` 97MB** = `du` 磁盘占用（含 435 个压缩松散对象文件 95.31 MiB + 元数据开销）；**历史 blob 97.9MB** = `git cat-file` objectsize **未压缩逻辑大小总和**（非磁盘占用，blob 压缩后更小）。三者不可直接互相比较。

| # | 项目 | 数值 | 说明 |
|---|---|---|---|
| 1 | 当前工作树总大小（不含 `.git`） | **164MB** | 其中 prototype 104MB + `.workbuddy` 60MB + 正式站与文档 ~0.5MB |
| 2 | `.git` 目录大小 | **97MB** | ⚠️ 全部为**松散对象**（435 个，压缩后磁盘占用 95.31 MiB，**in-pack = 0，从未 `git gc` 打包**）——历史重写评估时的关键事实：gc 打包通常可显著缩小 `.git`，通常无需历史重写；**gc 属 Git 写操作，仍需独立授权，执行前备份、执行后核验对象库与仓库状态** |
| 3 | `prototype/screenshots` | **73MB / 313 个文件** | 290 PNG（体积主体）+ 20 JSON + 3 patch |
| 4 | `prototype/recordings` | **31MB / 5 个 webm** | 最大单文件 16MB（phase25-liquid-glass-lab-demo.webm） |
| 5 | `prototype/` 整体 | **104MB / 328 个文件（HEAD）** | 占 Git 跟踪内容 99%+ |
| 6 | `.workbuddy/` | 60MB | **已被 `.gitignore` 排除**（不进 Git、不会发布），不计入仓库资产统计 |
| 7 | 正式站文件 | index.html 12K + style.css 36K + main.js 52K | 极轻 |
| 8 | Git 跟踪文件总数 | 357 | prototype 328 + 非 prototype 29（**22 份根级 MD** + 2 patch + `.learnings/LEARNINGS.md` + `.gitignore` + index.html / style.css / main.js；另 prototype/ 内 2 份 MD 含在 328 内） |

**Markdown 与未跟踪文件口径（只读命令实测）**：
| 指标 | 数值 | 统计范围与命令 |
|---|---|---|
| 根目录 MD 总数（工作树） | **28** | 仓库根 `*.md` 文件；命令 `ls *.md \| wc -l` |
| Git 跟踪 MD 总数 | **25** | 全仓库跟踪的 .md；命令 `git ls-files -- "*.md" \| wc -l`（= 根级 22 + `.learnings/LEARNINGS.md` + prototype/ 2） |
| Git 跟踪且位于根目录的 MD | **22** | 命令 `git ls-files -- "*.md" ":!*/*"` |
| 未跟踪 Phase 0 文件 | **6** | 命令 `git status --porcelain`（`??` 态：AUDIT/SPEC/PLAN/REVIEW/D1_ASSET_INVENTORY/契约 v2.0 草案） |
| 被 `.gitignore` 排除 | `.workbuddy/`（60MB） | 命令 `cat .gitignore`；**不纳入**仓库资产统计（不进 Git、不会发布） |

## 3. Git 历史对象占用（✅ 实测）

历史全部 blob：**381 个，合计 97.9MB**。按路径分组：

| 路径组 | blob 数 | 体积 | 占比 |
|---|---|---|---|
| `prototype/` | 314 | **96.9MB** | **99.0%** |
| 根目录正式文件/文档（index.html、style.css、main.js、MD 等） | 67 | 0.95MB | 1.0% |

**历史最大对象 TOP 10**（`git rev-list --objects --all` 按大小排序）：

| 大小 | 文件 |
|---|---|
| 15.9MB | `prototype/recordings/phase25-liquid-glass-lab-demo.webm` |
| 4.6MB | `prototype/screenshots/phase25-01-full-page.png` |
| 4.2MB | `prototype/recordings/page@bd15e329…webm` |
| 4.1MB | `prototype/recordings/liquid-glass-lab-demo.webm` |
| 3.7MB | `prototype/recordings/page@b29e32ed…webm` |
| 3.4MB | `prototype/screenshots/phase25-17-mobile-full.png` |
| 3.3MB | `prototype/screenshots/18-mobile-sim-full.png` |
| 1.6MB | `prototype/screenshots/01-full-page-light.png` |
| 1.3MB | `prototype/screenshots/17-firefox-fallback.png` |
| 0.84MB | `prototype/screenshots/phase25-14-motion-done.png` |

资产首次入库时间线（`--diff-filter=A`）：prototype 截图/录像自实验室早期提交（`c37ace5`、`21475ba`、`a3b1ea5`、`22e0d02` 等）陆续进入历史，跨多轮实验累计。

## 4. Pages 发布范围与线上可达性（✅ 本轮升级为实测，不再推断）

部署：GitHub Pages 用户站（wenjaper.github.io），main 分支根目录直出。

**线上 HTTP 状态实测（2026-11-30）**：

| URL | 状态 | 结论 |
|---|---|---|
| `/index.html` | **200** | 站点在线 |
| `/prototype/recordings/phase25-liquid-glass-lab-demo.webm` | **200** | **16MB 实验录像当前公网可达** |
| `/prototype/screenshots/phase25-01-full-page.png` | **200** | 截图公网可达 |
| `/PROJECT_DESIGN_CONTRACT.md` | **200** | 治理文档亦可公网访问 |
| `/prototype/screenshots/no-such-file-check-404.png`（对照组） | **404** | 验证有效：非全站盲 200 |

结论（✅ 实测，**抽样口径**）：**Pages 部署源配置为 main 分支根目录**（部署配置事实）；**已抽样的 prototype 录像、截图与治理文档当前公网可达**——抽样构成 = **有效文件路径 4 条 HTTP 200 + 不存在路径对照 1 条 HTTP 404（对照不计入成功访问数）**，抽样证实发布机制生效，但**其余 320+ 个资产未逐个验证，不得由抽样推导"全部已提交文件均已验证可达"**（见 §9）。6 份未跟踪的 Phase 0 MD（AUDIT/SPEC/PLAN/REVIEW/本报告/契约 v2.0 草案）不在发布范围（未提交）。

## 5. 正式页面引用情况（✅ grep 实测）

| 检查 | 结果 |
|---|---|
| `index.html` / `main.js` / `style.css` 对 `prototype` 的引用 | **0 处**（三文件分别 grep 计数 = 0） |
| 正式站对 `assets/`、`recordings/` 的引用 | 0 处 |
| 报告 MD 引用 `screenshots/` 的文档数 | **9 份**（LIQUID_GLASS_PROTOTYPE_REPORT、PHASE25_DIAGNOSIS、PHASE25_OPTIMIZATION_REPORT、PHASE26_FIX_REPORT、PHASE3_MIGRATION_REPORT、PHASE3_PRE_MIGRATION_AUDIT、REPAIR_PHASE_A_VALIDATION、REPAIR_PHASE_B_IMPLEMENTATION、PHASE0_FINAL_REVIEW）——**存在报告→截图证据链，处置前必须核对此清单防失链** |

## 6. 内容完全相同的重复资产（✅ 同 blob 哈希实测）

**12 组 blob 被多个文件共享**（约 24+ 个文件内容完全一致），典型：

| 重复组 | 文件 |
|---|---|
| webm ×2 组 | `page@b29e32ed…webm` = `phase26-toggle-demo.webm`；`page@bd15e329…webm` = 另一录制备份 |
| 截图多组 | `lg2-s2-blocks/grid-mat-off` ≡ `lg2-s2b-*`；`phase-b-f1-degraded-scrolled` ≡ `phase-b-http-f1-degraded-scrolled`；`phase25-09-navshape-a/b/c` ≡ `phase25-smoke-navshape-b/c`；`phase3-diff-*` 系列；`site-v1-dark/light-top`；`uiux-audit-dark/light`；`task1-after-desktop` ≡ `task2-1-top`；`phase-b-results` ≡ `phase-b-http-results` |

成因：多轮实验对同一状态重复截图/录像、测试脚本自动命名。**功能重复资产的体积已计入 Git（相同内容不重复占对象库，但占文件树与 Pages）**。

## 7. 五类资产分类（任务书 §一 D1 要求）

| 类别 | 内容 | 处置相关事实 |
|---|---|---|
| ① 当前工作树资产 | prototype 104MB（328 文件）+ 22 份已提交根级 MD（另 6 份 Phase 0 MD 未提交）+ 2 个 patch | **已提交文件处于 Pages 部署源范围（main 分支根目录）内，但实际公网可达性仅完成指定 URL 抽样验证（4 条 200 + 1 条 404 对照），其余文件未逐个验证**；未跟踪的 6 份 Phase 0 MD 不在部署源内；正式站零引用 |
| ② Git 历史资产 | 96.9MB prototype blob（99% 历史占用）；`.git` 97MB 全松散无 pack | 普通删除不影响历史；`git gc` 通常可通过打包压缩对象，但属于 Git 写操作，须独立授权，执行前备份、执行后核验（与 §2/§8/§9 风险说明一致） |
| ③ Pages 实际发布资产 | **部署源配置 = main 分支根目录；当前工作树中的已提交文件处于该部署源范围内，但实际公网可达性仅完成指定 URL 抽样验证（4 条有效路径 200 + 1 条 404 对照，对照不计入成功数），其余文件未逐个验证，不得声称全部已提交文件均已逐个验证可达** | 排除发布需移出仓库根或调整部署结构 |
| ④ 正式页面引用资产 | **无**（正式站不引用任何 prototype 资产） | 删除不影响站点渲染 |
| ⑤ 测试证据 vs 冗余 | **证据价值高**：20 个 JSON 剖面/断言原始数据（<1MB）、关键结论截图（结论已沉淀 REPORT）；**冗余倾向**：12 组内容重复文件、5 个 webm（16MB 大头、有 REPORT 文字描述替代）、低价值 patch 快照 | 三级处置的建议分层见 PHASE0_FINAL_REVIEW.md §D1 |

## 8. 三级处置区分（本轮不执行，仅澄清概念）

| 操作 | 对象 | 效果 | 风险 |
|---|---|---|---|
| 从当前版本删除文件 | 工作树 + 下次提交 | 仓库工作区缩小；下次部署后 Pages 不再提供 | 不可逆恢复需靠历史；报告引用失链 |
| 从 Pages 发布内容排除 | 部署范围 | 文件留在仓库但公网不可达 | 需调整部署结构，Pages 行为需设计确认 |
| 从 Git 历史彻底移除 | 全部提交 | `.git` 真正缩小；clone 轻量化 | **破坏性最高**：SHA 全改写、需各设备重新 clone；且须先做 `git filter-repo`，用户明确授权后单独执行 |

**新增中立事实**：`.git` 97MB 全为松散对象（无 pack）。**`git gc` 通常不会重写 commit 历史，但属于 Git 写操作**：执行前仍需备份、经用户独立授权，执行后须核验对象库与仓库状态——不得描述为完全没有风险。若用户目标是"减小仓库体积"而非"清除历史文件"，gc 打包通常可显著缩小 `.git`（与历史重写互相独立）。此事实仅记录，本轮不执行。

## 9. 未验证项

- Pages 对单文件大小 / 仓库总量的隐性限制：未实测（GitHub 官方文档为外部依据，未逐条核对版本）
- 除抽样 4 条 URL 外的其余 320+ 资产的逐文件可达性：未逐个验证（抽样 + 404 对照已证明发布机制）
- `git gc` 后实际体积：未执行（只读边界内不运行写操作）
- 远端（GitHub）对象库体积与本地松散对象是否一致：远端不可从本地只读命令确认

## 10. 停止声明

按 D1 裁决：本报告为盘点终点，**不执行任何删除、迁移、历史重写或发布变更**。
后续任何处置须用户在 PHASE0_FINAL_REVIEW.md §决策清单中逐项授权后，作为独立任务执行。

---

## 附录：复现命令（全部只读）

以下命令在仓库根目录执行（Git Bash / POSIX shell），与正文统计口径一致；均无写操作：

```bash
# 工作区状态（§1 / §2 未跟踪数）
git status --porcelain

# 跟踪文件总数与目录分布（§2 表 #8：357 = prototype 328 + 非 prototype 29）
git ls-files | wc -l
git ls-files | sed 's|/.*||' | sort | uniq -c | sort -rn

# Markdown 五指标（§2 口径表：28 / 25 / 22 / 6 / .gitignore）
ls *.md | wc -l
git ls-files -- "*.md" | wc -l
git ls-files -- "*.md" ":!*/*" | wc -l
git status --porcelain | grep -c "^?? "
cat .gitignore

# 磁盘体积（§2 表：du 输出为 MiB 口径）
du -sh --exclude=.git .
du -sh .git prototype prototype/screenshots prototype/recordings .workbuddy

# 对象库打包状态（§2 表 #2：435 松散对象、in-pack = 0）
git count-objects -vH

# 历史 blob 总量与路径分布（§3：381 blob = 97.9MB 未压缩逻辑大小）
git rev-list --objects --all | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' \
  | awk '$1=="blob"{s+=$2; n++} END{printf "blobs=%d total=%.1fMB\n", n, s/1048576}'

# 历史最大对象 TOP（§3 TOP 10）
git rev-list --objects --all | git cat-file --batch-check='%(objecttype) %(objectsize) %(rest)' \
  | awk '$1=="blob"' | sort -k2 -nr | head -10

# 内容完全相同的重复资产（§6：同 blob 哈希多文件）
# ① 重复 blob 组数（仅输出数量）
git ls-files -s prototype | awk '{print $2}' | sort | uniq -d | wc -l
# ② 重复 blob 哈希及对应文件路径（重复对成对输出——§6 中 12 组重复的具体文件对应关系由此命令复现；
#    单独运行 ① 只能复现组数，不能输出路径对应关系）
git ls-files -s prototype | awk '{print $2, $4}' | sort | awk '{if ($1==prev) print prevfile"\n"$2; prev=$1; prevfile=$2}' | sort -u

# 正式站对 prototype 的引用（§5：应为 0）
grep -c "prototype" index.html main.js style.css

# Pages 线上抽样（§4：4 条 200 + 1 条 404 对照；示例）
curl -s -o /dev/null -w "%{http_code}" --max-time 20 "https://wenjaper.github.io/index.html"
curl -s -o /dev/null -w "%{http_code}" --max-time 20 "https://wenjaper.github.io/prototype/recordings/phase25-liquid-glass-lab-demo.webm"
curl -s -o /dev/null -w "%{http_code}" --max-time 20 "https://wenjaper.github.io/prototype/screenshots/phase25-01-full-page.png"
curl -s -o /dev/null -w "%{http_code}" --max-time 20 "https://wenjaper.github.io/PROJECT_DESIGN_CONTRACT.md"
curl -s -o /dev/null -w "%{http_code}" --max-time 20 "https://wenjaper.github.io/prototype/screenshots/no-such-file-check-404.png"
```

> 注：`git rev-list --objects --all` 遍历全部历史对象，仓库较大时耗时数分钟；其余命令均为秒级。任何对上述数据的复核都是只读操作，不构成资产处置授权。
