# WenJaper 的个人网站

一个零依赖、零构建步骤的静态个人网站 MVP，直接托管在 GitHub Pages 上。

## 本地预览

在项目目录执行：

```bash
python -m http.server 8000
```

然后打开 <http://localhost:8000>。也可以直接双击 `index.html` 在浏览器中查看（GitHub API 数据可能受本地文件协议限制，其它内容正常）。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `index.html` | 页面结构与全部文案 |
| `style.css` | 样式、配色与响应式布局 |
| `main.js` | 导航、滚动动画、GitHub 数据加载 |
| `README.md` | 本说明 |

## 改成你自己的内容

1. **个人介绍、邮箱**：打开 `index.html`，搜索 `TODO`，按注释替换文案和邮箱地址。
2. **技能列表**：编辑 `index.html` 里的 `#skill-grid` 列表项。
3. **作品卡片**：默认自动读取 GitHub 公开仓库（按最近更新排序，最多 6 个），无需手动维护；想改数量就调整 `main.js` 里的 `MAX_PROJECTS`。API 不可用时会显示内置的备用卡片。
4. **头像和统计数字**：自动来自 GitHub 用户 `WenJaper`；离线时显示 `index.html` 中的静态兜底值。
5. **主题颜色**：改 `style.css` 顶部 `:root` 里的 `--primary`、`--accent` 等变量即可。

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
