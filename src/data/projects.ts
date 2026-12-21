import { pins } from './github-pins.json';

// Optional bilingual captions and artwork, independent of the current pin order.
const captions = [
  {
    repo: 'QwenLM/Qwen-Image',
    icon: 'image',
    en: 'Generate and edit images with precise control over text and lettering.',
    zh: '生成和编辑图像，精细控制画面中的文字与排版。',
  },
  {
    repo: 'QwenLM/Qwen-Image-2.1',
    icon: 'transparency',
    en: 'Create transparent images, edit layers and extract subjects from photos.',
    zh: '生成透明背景图像，编辑图层，或从照片中提取主体。',
  },
  {
    repo: 'QwenLM/Qwen-Image-Layered',
    icon: 'layers',
    en: 'Split a single image into layers that can be edited independently.',
    zh: '将一张图像拆解为可以独立编辑的图层。',
  },
  {
    repo: 'QwenLM/Qwen-SVG',
    icon: 'curve',
    en: 'Represent graphics, text and sound together in a single code file.',
    zh: '用同一份代码描述图形、文字与声音。',
  },
  {
    repo: 'huggingface/diffusers',
    icon: 'diffusion',
    en: 'A PyTorch library for generating images, video and audio with diffusion models.',
    zh: '用扩散模型生成图像、视频与音频的 PyTorch 工具库。',
  },
  {
    repo: 'microsoft/samples-for-ai',
    icon: 'book',
    en: 'Deep learning examples for TensorFlow, CNTK and other frameworks.',
    zh: '基于 TensorFlow、CNTK 等框架的深度学习入门示例。',
  },
];

export const projects = pins.map(({repo, stars, description}) => {
  const caption = captions.find(item => item.repo.toLowerCase() === repo.toLowerCase());
  return {
    repo, stars,
    icon: caption?.icon ?? 'repo',
    en: caption?.en ?? (description || 'GitHub repository by ' + repo.split('/')[0]),
    zh: caption?.zh ?? (description || repo.split('/')[0] + ' 的 GitHub 仓库'),
  };
});
