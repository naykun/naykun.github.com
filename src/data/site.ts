import { login } from './github-pins.json';

// Content lives here; layout lives in components, visual tokens in styles/theme.css.
import { scholar } from './research';
export { scholar };
export const githubProfile = 'https://github.com/' + login;
export const site = {
  name: 'naykun',
  title: 'Kun Yan — Research & Notes',
  description: 'Kun Yan, Research Scientist on Alibaba’s Qwen team and a core contributor to Qwen-Image and Step-Video. Research and notes on multimodal generation.',
  position: { en: 'Research Scientist at', zh: '算法科学家' },
  team: { en: 'Qwen, Alibaba', zh: '阿里巴巴 · 通义千问', href: 'https://qwen.ai/' },
  intro: 'I joined Qwen as an Alibaba Star in June 2025 to work on unified multimodal generation. I’ve been a core contributor to Qwen-Image at Alibaba and Step-Video at StepFun. During my joint PhD, I worked on multimodal understanding and generation with Dr. Shuai Ma at Beihang University and with Dr. Ming Zhou, Dr. Nan Duan, and my mentor Dr. Lei Ji at Microsoft Research Asia.',
  introZh: '2025 年 6 月，我以「阿里星」身份加入通义千问，研究统一多模态生成。我是 Qwen-Image 的核心贡献者，此前也是阶跃星辰 Step-Video 的核心贡献者。读博时，我在北京航空航天大学和微软亚洲研究院接受联合培养，和马帅博士、周明博士、段楠博士以及我在微软的导师纪蕾博士一起研究多模态理解与生成。',
  links: [
    { label: 'Google Scholar', icon: 'googlescholar', href: scholar.url },
    { label: 'GitHub', icon: 'github', href: githubProfile },
    { label: '@kun_yan', icon: 'x', href: 'https://x.com/kun_yan' },
    { label: 'Zhihu', icon: 'zhihu', zh: '知乎', href: 'https://www.zhihu.com/people/yan-kun-34-27' },
    { label: 'Email', icon: 'email', zh: '邮箱', href: 'mailto:yankun1138283845@foxmail.com' },
  ],
  // Reorder or remove sections here. Empty sections are automatically hidden.
  sections: ['projects', 'industry', 'education', 'notes', 'news', 'life'] as const,
};
export const news: { date: string; text: string; href?: string }[] = [];
export const photos: { src: string; alt: string; caption: string }[] = [];
