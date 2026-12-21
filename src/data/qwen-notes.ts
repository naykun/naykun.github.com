// Article dates follow the Qwen Research index in Beijing time.
const articles = [
  {
    id: 'qwen-svg', date: '2026-12-10',
    en: 'Qwen-SVG — Generating vision, language and audio with code',
    title: 'Qwen-SVG — 用纯代码统一生成视觉、语言与音频',
  },
  {
    id: 'qwen-image-2.1', date: '2026-09-20',
    en: 'Qwen-Image-2.1 — Image generation and editing in one compact model',
    title: 'Qwen-Image-2.1 — 小模强效，创改一体',
  },
  {
    id: 'qwen-image-3.0', date: '2026-07-21',
    en: 'Qwen-Image-3.0 — Rich content, authentic details and deep knowledge',
    title: 'Qwen-Image-3.0 — 内容丰实、细节真实、知识厚实',
  },
  {
    id: 'qwen-image-2.0', date: '2026-02-10',
    en: 'Qwen-Image-2.0 — Professional infographics and photorealism',
    title: 'Qwen-Image-2.0 — 专业信息图与写实图像生成',
  },
  {
    id: 'qwen-image-2512', date: '2025-12-31',
    en: 'Qwen-Image-2512 — Finer details, greater realism',
    title: 'Qwen-Image-2512 — 更细腻，更真实',
  },
  {
    id: 'qwen-image-edit-2511', date: '2025-12-23',
    en: 'Qwen-Image-Edit-2511 — Improving consistency across edits',
    title: 'Qwen-Image-Edit-2511 — 提升图像编辑的一致性',
  },
  {
    id: 'qwen-image-layered', date: '2025-12-19',
    en: 'Qwen-Image-Layered — Separating images into editable layers',
    title: 'Qwen-Image-Layered — 将图像拆解为可编辑的图层',
  },
  {
    id: 'qwen-image-edit-2509', date: '2025-09-23',
    en: 'Qwen-Image-Edit-2509 — Multi-image editing and improved consistency',
    title: 'Qwen-Image-Edit-2509 — 多图编辑与一致性提升',
  },
  {
    id: 'qwen-image-edit', date: '2025-08-19',
    en: 'Qwen-Image-Edit — Higher quality and efficiency in image editing',
    title: 'Qwen-Image-Edit — 更高质量、更高效率的图像编辑',
  },
  {
    id: 'qwen-image', date: '2025-08-04',
    en: 'Qwen-Image — Native text rendering in generated images',
    title: 'Qwen-Image — 图像生成中的原生文字渲染',
  },
];

export const qwenNotes = articles.map(({id, ...article}) => ({
  ...article,
  url: 'https://qwen.ai/blog?id=' + id,
  tags: [id === 'qwen-svg' ? 'Qwen-SVG' : 'Qwen-Image'],
  external: true,
}));
