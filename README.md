# WenJaper 的个人网站

一个零依赖、零构建步骤的静态个人网站，直接托管在 GitHub Pages 上。
视觉体系采用两层设计：**控制层**（导航 / 幽灵按钮 / 状态卡 / 回顶按钮）使用 B 平衡液态玻璃材质，**内容层**（统计 / 技能 / 作品 / 联系）保持实色卡片，保证可读性优先。
导航为**悬浮圆角液态玻璃胶囊**：不通栏、不吸顶，以内容宽度居中悬浮于顶部 14px，四周露出背景环境。

## 液态玻璃实现说明

- **材质参数**集中在 `style.css` 顶部 `:root`：`--glass-tint: 0.24`、`--glass-blur: 16px`、`--glass-sat: 1.6`（Phase 2.5 实验室验收通过的 B 平衡方案），改这三个值即可整体调浓淡。
- **降级链路**：
  1. 不支持 `backdrop-filter` → 自动回退高不透明实色面板（`.no-glass`）；
  2. Chromium 内核桌面端 → 导航胶囊叠加 SDF 边缘折射（`feImage + feDisplacementMap`，位移图由 `main.js` 用 canvas 按胶囊实际尺寸与圆角生成，中心平整、仅边缘带弯光，全站唯一折射件）；
  3. Safari / Firefox → 保持 blur-only 液态玻璃（折射增强类声明被引擎丢弃时基础模糊不受影响）；
  4. 移动端 / 触屏 → 折射关闭、blur 降为 12px。
- **无持续动画反模式**：扫光、全屏色相旋转、白色描边高光均已移除；仅保留光斑呼吸与头像浮动两个低成本氛围动画，且尊重 `prefers-reduced-motion`。

## 本地预览

在项目目录执行：

```bash
python -m http.server 8000
```

然后打开 <http://localhost:8000>。也可以直接双击 `index.html` 在浏览器中查看（GitHub API 数据可能受本地文件协议限制，其它内容正常）。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构与全部文案；含 SDF 滤镜载体 `#sdf-defs` |
| `style.css` | 样式、B 玻璃材质 tokens、双层降级声明与响应式布局 |
| `main.js` | 导航、滚动动画、玻璃能力检测、导航 SDF 折射（可选导航收缩开关默认关）、GitHub 数据加载 |
| `README.md` | 本说明 |

设计/实验过程文档（`LIQUID_GLASS_*.md`、`PHASE25_*.md`、`PHASE26_*.md`、`PHASE3_*.md`）与 `prototype/` 独立实验室仅在工作区与本地备份中留存，不参与网站运行，也不纳入版本库。

## 改成你自己的内容

1. **个人介绍**：打开 `index.html`，编辑 hero 区与「关于」段落文案。
2. **技能列表**：编辑 `index.html` 里的 `#skill-grid` 列表项。
3. **作品卡片**：默认自动读取 GitHub 公开仓库（按最近更新排序，最多 6 个），无需手动维护；想改数量就调整 `main.js` 里的 `MAX_PROJECTS`。API 不可用时会显示内置的备用卡片。
4. **头像和统计数字**：自动来自 GitHub 用户 `WenJaper`；离线时显示 `index.html` 中的静态兜底值。
5. **主题颜色**：改 `style.css` 顶部 `:root` 里的 `--primary`、`--accent` 等变量即可。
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
- 增加深浅色主题切换
