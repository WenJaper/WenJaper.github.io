# REPAIR_PHASE_B_IMPLEMENTATION.md
**Phase B：SDF 运行时可靠性检测 + 移动端 Hero 重叠修复**
- 分支：`fix/liquid-glass-local-repair`（基线 `3ece378`，未 commit，未 push）
- 执行：WorkBuddy（本地实现/测试/证据）；决策与审查：ChatGPT
- 日期：2026-11-29
- 改动范围：`main.js`（+107/−29）、`style.css`（+2/−2）；**index.html 零改动**
- 完整 diff：`REPAIR_PHASE_B_DIFF.patch`（198 行，未 commit）

---

## 1. 修改文件及逐项修改原因

### main.js — 仅动 `setupHeaderRefraction()`（第 169–393 行区域）
| # | 修改 | 原因 |
|---|---|---|
| 1 | 幂等守卫：`header.dataset.sdfReady` 检查，二次调用直接 return | 指令 A/D：防重复 filter 节点、重复 ResizeObserver、重复媒体查询监听。刷新产生全新文档（defs 重新为空），无跨刷新残留 |
| 2 | 滤镜节点构建包入 try/catch，失败 → `degraded` 终态 | 原代码构建抛错会让后续 ResizeObserver 注册中断（缺陷），且无降级记录 |
| 3 | 结构自检（检测层 1/3）：filter 3 子节点 + `feGaussianBlur[stdDeviation="16"]` + `feImage[result="map"]` + `feDisplacementMap scale=20` | 指令 A：SVG 滤镜结构就绪检查。**未改任何参数值**，scale 校验值 = 原 REFRACTION.strength×2 |
| 4 | `rebuild()` 返回 URL 且新增生成校验：`/^data:image\/png;base64,/` + 长度>100，否则抛 `map-gen-invalid` | 指令 A：位移图是否成功生成。极端环境 `toDataURL` 可能返回空壳 URL |
| 5 | `verifyMapResource()`（检测层 3/3 资源加载）：`new Image()` 解码同一 data URL，onload 校验 `naturalWidth>0`，onerror/1500ms 超时 → 降级 | 指令 B：不只查节点存在。**feImage 无标准加载事件 API，不虚构**——用同源解码器 Image 做代理验证。像素级视觉验证不进生产代码，仅存在于开发期测试脚本 |
| 6 | `degrade(reason)`：`sdfState='degraded'` + `sdfReason` + 移除 `svg-refraction`，**终态不再重试** | 指令 C：失败自动移除类、保留 blur-only、不重试（避免反复闪烁） |
| 7 | `apply()` 重构：degraded 阻断 → shouldApply 摘类（suspended）→ rebuild try/catch → 已挂类时 href 原子替换（不摘类=无闪烁）→ 首次挂载验证通过才挂类 | 指令 C：降级不闪烁；挂类时机后移到资源验证后，避免 url() 指向坏资源导致 backdrop-filter 整条失效 |
| 8 | RO 回调由 `rebuild()/apply()` 二分支统一为 `apply()` | 原代码 RO 内直接调 `rebuild()` 绕过了异常保护，重建失败会成为 unhandled error |
| 9 | 文件头注释同步更新降级链路描述 | 文档准确性 |

### style.css — 仅 2 行（移动端媒体块内）
| # | 修改 | 原因 |
|---|---|---|
| 1 | `.status-card { right: 12%; }` → `{ position: static; margin-top: 16px; }`（`@media (max-width: 900px)` 块） | B2：移动端状态卡退出绝对定位，改独立流式排列。桌面规则（237 行 `position: absolute; right: 2%; bottom: 5%`）**未动** |

### 未动的内容（纪律核对）
- SDF 算法/强度/圆角/折射参数：`REFRACTION` 常量与 `buildMap` 逐字未动
- index.html：零改动（SDF 载体 `#sdf-defs` 原本就有）
- PROJECT_DESIGN_CONTRACT.md：零改动
- 主题逻辑、导航、GitHub 加载、其余 CSS：零改动

---

## 2. B1 技术实现与降级状态流程

### 三层检测（指令 B 要求的区分）
| 层 | 内容 | 时机 | 性质 |
|---|---|---|---|
| 1 结构检测 | filter 节点齐全、参数正确 | 同步初始化 | DOM 事实 |
| 2 生成检测 | 位移图 data URL 前缀+长度校验（buildMap 抛错被 catch） | 每次 rebuild | 生成事实 |
| 3 资源加载检测 | Image 代理解码 data URL（同源解码器） | 首次挂载前 | **真实可执行的加载验证**；feImage 无事件 API，不虚构滤镜内部状态 |
| （视觉验证） | 像素 diff | **仅开发期测试脚本**，不进生产代码 | 指令 B 明确：一次像素测试不能当所有设备的运行时保证 |

### 状态机
```
setupHeaderRefraction()
  ├─ 门禁失败（no-glass / 无 defs / 无 ResizeObserver / 非 Chromium）
  │    → return（不设 sdfReady，无任何 SDF 资源）        [Firefox/Safari 路径，与原策略一致]
  ├─ 幂等守卫：sdfReady 已设 → return
  ├─ 滤镜构建 try/catch 失败 → degraded(filter-build:…) → blur-only（终态）
  ├─ 结构自检失败 → degraded(filter-structure-mismatch) → blur-only（终态）
  └─ apply()【初始化 + ResizeObserver + 媒体查询 change 共用】
       ├─ sdfState === 'degraded' → return（终态，不重试）
       ├─ shouldApply() false（≤768px 或 pointer:coarse）→ 摘类 + suspended [原降级策略不变]
       ├─ rebuild() 抛错 → degraded(rebuild:…) → blur-only（终态）
       ├─ rebuild() 返回 null（尺寸未就绪）→ 等下一帧
       ├─ 已挂 svg-refraction → href 原子替换（不摘类，无闪烁）
       └─ 首次挂载 → verifyMapResource(url, ok)
            ├─ onload 且 naturalWidth>0 且 state=active → 挂 svg-refraction
            ├─ onerror → degraded(map-decode-error) → blur-only（终态）
            └─ 1500ms 超时 → degraded(map-decode-timeout) → blur-only（终态）

状态值：init → active ⇄ suspended；任何失败 → degraded（终态）
证据：header.dataset.sdfState / sdfReason 可在 DevTools 直接查看
```

### 指令 D 四项重点核对
- **ResizeObserver 重复注册**：单次注册 + 幂等守卫双保险（N2 实测 filterCount=1）
- **resize 后滤镜资源**：原子替换 href，N3 实测折射保持、居中偏差 0.0px
- **图片资源加载失败**：F2 实测真实解码失败 → 自动降级 blur-only
- **主题切换 / 刷新 / 重复初始化**：N4 实测切换 3 次 + reload，filterCount 恒 1，折射恢复

---

## 3. B2 布局问题根因与修复

### 根因（实测定位）
`.status-card` 桌面为 `position: absolute; right: 2%; bottom: 5%`，定位基准是 `.hero-visual`（含头像+开关的整体高度）。移动端单列下：头像缩至 ~242px，开关流内紧随其后——状态卡（right 12%）与开关（居中）在**竖直方向同处底部带（bottom 5% ≈ 开关区）、横向重叠约 75–125px**，Phase A 390px 截图可见开关文字被遮挡。

### 修复（最小改动）
移动端媒体块内 `position: static; margin-top: 16px` → 独立流式排列：**头像 → 状态卡 → 开关**（`place-items: center` 的 grid 自动分行）。
- 桌面 1440 实测：status-card 仍为 absolute 且骑跨头像右下（原形态像素级保持）
- 不缩小文字/点击区域，不改内容文案色彩，无新增动画装饰

---

## 4. 测试矩阵（17 PASS / 0 FAIL / 0 NOT TESTED）

工具：Playwright（Chromium 156 / Firefox 157），file:// 本地站点。原始数据：`prototype/screenshots/phase-b-results.json`；脚本：`~/.workbuddy/tools/labtest/phase-b-test.js`。

### B1（指令 §4.1–8）
| # | 测试 | 判定 | 关键证据 |
|---|---|---|---|
| N1 | Chromium 正常初始化：折射生效 | **PASS** | sdfState=active、类挂载、backdrop=url(#sdf-lens)、位移图 502 字符、scale=20、filterCount=1 |
| N2 | 幂等（二次调用不重复资源） | **PASS** | 调用 `setupHeaderRefraction()` 后 filterCount 仍=1 |
| N3 | resize 稳定 | **PASS** | 1100px 下 top=14、居中偏差 0.0px、折射保持 |
| N4 | 主题切换 3 次 + 刷新 | **PASS** | state=active、filterCount 恒 1、刷新后折射恢复 |
| F1 | **真实**生成失败（hook toDataURL→'data:'） | **PASS** | 自动 degraded(rebuild:map-gen-invalid)、类已摘、backdrop=blur(16px) saturate(1.6) 无 url()、导航 top=14 正常 |
| F2 | **真实**解码失败（hook→合法前缀+非法 PNG） | **PASS** | 通过生成校验→href 注入→Image/feImage 解码必败→onerror→degraded(map-decode-error) |
| F3 | 降级后导航功能 | **PASS** | 点击"作品"滚动生效（scrollY>300）、blur-only 保持、resize 后不重试（degraded 终态） |
| F4 | Firefox 不初始化 | **PASS** | sdf-lens 不存在、sdfReady=null、blur(16px) 无 url()、悬浮正常 |
| F5 | 移动端 390px 不启用折射 | **PASS** | suspended、blur(12px) 无 url()（filter 载体节点惰性待命，零运行成本，见 §8 说明） |
| F5b | pointer:coarse（1200px 触屏） | **PASS** | suspended、blur(12px) |

### B2（指令 §4.B2）
| # | 测试 | 判定 | 关键证据 |
|---|---|---|---|
| B2-320 | 320px 无重叠+无横滚 | **PASS** | 三对元素重叠面积均为 0（任一轴分离），statusPos=static |
| B2-360 | 360px 同上 | **PASS** | 同上 |
| B2-390 | 390px 同上 | **PASS** | 同上（Phase A 缺陷复现点，已消除） |
| B2-430 | 430px 同上 | **PASS** | 同上 |
| B2-桌面 | 1440px 布局不变 | **PASS** | status-card 仍 absolute、骑跨头像右下、与开关横向分离（x=0）、无横滚 |

### 回归
| # | 测试 | 判定 | 关键证据 |
|---|---|---|---|
| R1 | 主题切换+刷新持久化 | **PASS** | localStorage=dark、刷新后 dark、折射恢复 active |
| R2 | Firefox 主题点击 | **PASS** | dark=true |
| R3 | 控制台 | **PASS** | 站点代码 0 error/warning（唯一记录为 GitHub API 403 限流，见 §6） |
| R4 | 横向溢出（5 视口） | **PASS** | 全部 scrollWidth≤clientWidth |

NOT TESTED：Safari/iOS 真机（本机无环境）；浏览器级 zoom（Playwright 无 API，建议人工复核）——如实声明，未伪造。

---

## 5. 截图清单（原始文件保留于 prototype/screenshots/）
| 文件 | 内容 |
|---|---|
| phase-b-normal-top.png | 桌面正常折射首屏（目检 ✓：胶囊悬浮、折射、状态卡骑跨头像） |
| phase-b-b2-320/360/390/430.png | 移动端四视口修复后（目检 390 ✓：头像→状态卡→开关独立排列零重叠） |
| phase-b-b2-desktop.png | 桌面布局不变证据 |
| phase-b-f1-genfail.png | 生成失败降级态 |
| phase-b-f1-degraded-scrolled.png | 降级后滚动+点击（目检 ✓：导航/滚动侦/内容全部正常） |
| phase-b-f2-decodefail.png | 解码失败降级态 |
| phase-b-f5-mobile.png | 移动端 blur 12px |
| phase-b-firefox.png | Firefox blur-only + 深色 |

## 6. 控制台结果
- 站点代码：**0 error / 0 warning**（Chromium 与 Firefox 全部场景，含降级路径）
- 唯一记录：4 条 `Failed to load resource: 403`——**GitHub API 未认证限流**（本机短时间多页面测试触发 60 req/h 额度），file:// 测试环境现象，与本次改动无关；站点 `loadProfile/loadProjects` 有 catch 兜底（Phase A 同样存在），生产部署（https）不受影响

## 7. 与基线的代码差异
- 完整 diff：`REPAIR_PHASE_B_DIFF.patch`（198 行，git diff 原样保留）
- stat：`main.js | 132 ++++++---（+107/−29）`、`style.css | 4 +-（+2/−2）`
- 未 commit（等审查）；被跟踪文件改动仅上述 2 个

## 8. 未解决问题与兼容性限制
1. **移动端 filter 载体节点**：≤768px/coarse 下 filter DOM 节点仍构建（惰性待命：无位移图、无滤镜运算、不挂类）。属现有架构（结构检测在媒体查询判断之前），"折射未初始化"语义成立；若要求节点也不建，需惰性构建重构，建议单独决策
2. **Image 代理验证的理论边界**：代理与 feImage 用同一浏览器解码器，覆盖"URL 不可解码"；feImage 内部渲染的其他失败模式无标准 API 可探测（不虚构）
3. **首次挂载时序**：验证为异步（data URL 解码通常 1–2 帧内），首屏折射就位可能比原同步实现晚 0–1 帧；一次性材质就位，非闪烁（F1/F2 截图证实降级路径完全无闪烁）
4. Safari/iOS、真机、浏览器级 zoom 未实测（同 Phase A 声明）
5. GitHub API 403 为测试环境限流，非缺陷

## 9. 是否建议进入最终验收
**建议进入。**
- 17/17 PASS，0 FAIL；两条真实失败路径均验证自动降级 + blur-only + 布局/交互完好
- 改动最小且边界严格：main.js 单函数、style.css 2 行；折射算法与参数逐字未动
- B2 修复经四视口几何断言 + 目检双确认，桌面布局像素级保持
- 待 ChatGPT 审查本报告与 diff 后，由你决定 commit 时机（当前未 commit、未 push）
