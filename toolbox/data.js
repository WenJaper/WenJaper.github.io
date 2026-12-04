/* ============================================================
   WenJaper Toolbox · 静态资源数据
   新增资源只需往 resources 数组追加一条；页面组件不需要改动。
   字段约定：
     id          唯一标识（收藏持久化用，稳定不变）
     name/url    名称 / 外链
     description 简短用途描述（只写已知事实，不编造使用记录）
     category    一级分类（必须取自 categories）
     subcategory 二级分类（自由文本，可为空串）
     type        Tool / Website / Resource
     status      in-use（正在使用） / experienced（体验过） / saved（仅收录）
     tags        标签数组，同时用于搜索与标签筛选
     note        个人备注；空串表示「暂无」，页面不展示
     addedAt     真实收录日期 YYYY-MM-DD（用于「最近添加」排序）
   ============================================================ */
window.TOOLBOX_DATA = Object.freeze({
  categories: [
    'Design & Inspiration',
    'Development',
    'AI & Models',
    'Creative Resources',
    'Productivity',
    'Learning & Reference',
  ],
  statusLabels: Object.freeze({
    'in-use': '正在使用',
    experienced: '体验过',
    saved: '仅收录',
  }),
  resources: Object.freeze([
    {
      id: 'notegpt-ai-image-generator',
      name: 'NoteGPT AI Image Generator',
      url: 'https://notegpt.io/ai-image-generator',
      description: '在线 AI 图片生成工具，支持 GPT Image 与多模型选择。',
      category: 'AI & Models',
      subcategory: 'AI Image Generation',
      type: 'Tool',
      status: 'experienced',
      tags: ['AI 图片生成', 'GPT Image', '多模型', '在线工具'],
      note: '',
      addedAt: '2026-12-03',
    },
    {
      id: 'easemate-ai-image-generator',
      name: 'EaseMate AI Image Generator',
      url: 'https://www.easemate.ai/ai-image-generator',
      description: '在线 AI 图片生成工具，支持 GPT Image 与多模型生成。',
      category: 'AI & Models',
      subcategory: 'AI Image Generation',
      type: 'Tool',
      status: 'experienced',
      tags: ['AI 图片生成', 'GPT Image', '多模型', '在线工具'],
      note: '',
      addedAt: '2026-12-03',
    },
    {
      id: 'mirage-ai',
      name: '蜃境 AI（Mirage AI）',
      url: 'https://mirageai.top/',
      description: '支持参考图与提示词模板的 AI 生图工具，带有灵感社区。',
      category: 'AI & Models',
      subcategory: 'AI Image Generation',
      type: 'Tool',
      status: 'experienced',
      tags: ['GPT Image 2', 'AI 生图', '参考图', '提示词模板', '灵感社区'],
      note: '',
      addedAt: '2026-12-03',
    },
  ]),
});
