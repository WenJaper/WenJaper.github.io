# WenJaper 的个人网站

一个零构建步骤的静态个人网站，直接托管在 GitHub Pages 上。
液态玻璃 UI 由 **GooseHyperGlassCDN 2.5**（纯 WebGL 组件库）渲染，架构遵循 Apple HIG 两层纪律（校准自 [dickwu/apple-design-skill](https://github.com/dickwu/apple-design-skill)）：

- **功能层**（玻璃只在这里）：悬浮导航胶囊 `single-bottom-tabs`、首屏按钮组 `buttons`、深色模式开关 `single-toggle`——共 3 个 `<liquid-glass>` 组件；Siri Wave 已移除。
- **内容层**：统计 / 技能 / 作品 / 联系全部为实色卡片，永不上玻璃。

## 液态玻璃接入说明

严格遵循[官方文档](https://glass.goose.cc.cd/doc/)要求：

1. **引入**：`<head>` 内一行 `<script src="https://glass.goose.cc.cd/liquid-glass.js" defer></script>`（~345KB，gzip 后 95KB，零运行时依赖）；
2. **写标签**：`<liquid-glass mode="..." style="width:...;height:...">`——必须显式设置宽高，Canvas 无宽高不渲染；
3. **JS 注入数据**：`setTabs([NAV_TABS])` / `setButtons(HERO_BUTTONS)` 一律在元素渲染后的 `requestAnimationFrame` 内调用，不用 HTML 属性传 JSON；SVG 图标必带 `viewport: 24`（默认 960 会把图标缩成蚂蚁）；
4. **事件**：`lg-statechange`（开关 / 标签）、`lg-buttontap`（按钮组）、`lg-back`（返回箭头 → 回到顶部）统一 document 委托监听；
5. **主题切换**：拨动玻璃开关 → `body.dark` 翻转 CSS 变量 + 组件按官方 SPA 标准模式重建（先 `remove()` 释放 WebGL 上下文，再 append → 设 mode → 传壁纸 → 注入，错峰 150ms）；
6. **壁纸折射**：WebGL 组件无法直接采样 DOM 背景，`main.js` 用 1440×900 Canvas 快照重绘原站渐变、三处光斑和电路走线，再传给 `wallpaper` 属性。该快照是静态近似，不会与 CSS 光斑动画逐帧同步。

**降级**：CDN 不可达 / 组件未注册时，`main.js` 看门狗显形实色降级导航（正常时仅屏幕阅读器可见）。

**响应式（HIG）**：桌面导航胶囊悬浮顶部；≤900px 停靠底部（bottom-tabs 本义 + HIG tab-bar 惯例）并避让安全区；触控目标 ≥44×44pt；尊重 `prefers-reduced-motion`。

## 本轮界面修订\n\n- 已移除 Siri Wave 的 HTML 节点、组件配置和专属 CSS。\n- 收紧导航、首屏按钮组和主题开关的占位尺寸，避免玻璃组件压过页面内容。\n- 壁纸快照补入电路线路与节点，并使用与原背景相同的画布比例；动态光斑以静态中间态近似。\n- 深色模式选择写入 `localStorage`，首次访问遵循系统主题偏好。\n- 主题连续切换时取消上一轮未执行的重建定时器，避免旧任务覆盖新状态。\n\n## 本地预览

在项目目录执行：

```bash
python -m http.server 8000
```

然后打开 <http://localhost:8000>。也可以直接双击 `index.html` 在浏览器中查看（GitHub API 数据可能受本地文件协议限制，其它内容正常）。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构与全部文案；3 个 `<liquid-glass>` 组件标签 |
| `style.css` | 内容层样式、深色模式变量、组件宿主布局与响应式 |
| `main.js` | 组件注入（setTabs/setButtons）、主题重建与持久化、滚动侦、事件接线、GitHub 数据加载 |
| `README.md` | 本说明 |

设计/实验过程文档与 `prototype/` 独立实验室仅在工作区与本地备份中留存，不参与网站运行，也不纳入版本库。

## 改成你自己的内容

1. **个人介绍**：打开 `index.html`，编辑 hero 区与「关于」段落文案。
2. **技能列表**：编辑 `index.html` 里的 `#skill-grid` 列表项。
3. **作品卡片**：默认自动读取 GitHub 公开仓库（按最近更新排序，最多 6 个），无需手动维护；想改数量就调整 `main.js` 里的 `MAX_PROJECTS`。API 不可用时会显示内置的备用卡片。
4. **头像和统计数字**：自动来自 GitHub 用户 `WenJaper`；离线时显示 `index.html` 中的静态兜底值。
5. **主题颜色**：改 `style.css` 顶部 `:root` 里的 `--primary`、`--accent` 等变量即可；玻璃壁纸快照的配色在 `main.js` 的 `makeWallpaper` 中同步调整。
6. **邮件联系**：联系区当前指向 GitHub 主页；想启用邮件，把该按钮换成 `mailto:你的邮箱` 链接（`index.html` 联系区内有注释示例）。

## 发布到 GitHub Pages

仓库名 `WenJaper.github.io` 正好符合 GitHub 用户站点的命名规则：

```bash
git add .
git commit -m "Add personal website MVP"
git push origin main
```

然后在 GitHub 仓库页面进入 **Settings → Pages**，Source 选择 **Deploy from a branch**，分支选 `main`、目录选 `/ (root)`，保存。稍等片刻即可通过 <https://wenjaper.github.io> 访问。

> 如果默认分支是 `master`，选择对应分支即可。

## 下一步可以做的

- 补充真实的自我介绍、经历和项目说明
- 加一个博客 / 笔记页面（Markdown 或 MDX）
- 接入评论、访问统计或自定义域名
