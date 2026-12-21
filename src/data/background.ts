// Public summaries only. Dates use YYYY-MM or YYYY. Equal dates display once.
type Label = { en: string; zh: string };
type Position = {
  start?: string;
  end?: string;
  role: Label;
  focus?: Label;
  distinction?: Label;
};
type Institution = {
  mark: 'qwen' | 'stepfun' | 'microsoft' | 'momenta' | 'beihang';
  organization: Label;
  positions: Position[];
};

export const industry: Institution[] = [
  {
    mark: 'qwen',
    organization: { en: 'Qwen, Alibaba', zh: '阿里巴巴 · 通义千问' },
    positions: [
      {
        start: '2025-06',
        role: { en: 'Research Scientist', zh: '算法科学家' },
        distinction: { en: 'Alibaba Star', zh: '阿里星' },
        focus: { en: 'Unified multimodal generation', zh: '统一多模态生成' },
      },
      {
        role: { en: 'Research Intern', zh: '研究实习生' },
        focus: { en: 'Core contributor to Qwen-Image', zh: 'Qwen-Image 核心贡献者' },
      },
    ],
  },
  {
    mark: 'stepfun',
    organization: { en: 'StepFun', zh: '阶跃星辰' },
    positions: [{
      start: '2024-05', end: '2025-03',
      role: { en: 'Research Intern', zh: '研究实习生' },
      focus: { en: 'Core contributor to Step-Video', zh: 'Step-Video 核心贡献者' },
    }],
  },
  {
    mark: 'microsoft',
    organization: { en: 'Microsoft Research Asia', zh: '微软亚洲研究院' },
    positions: [
      {
        start: '2019-08', end: '2024-05',
        role: { en: 'Joint PhD Student, Natural Language Computing Group', zh: '自然语言计算组联合培养博士生' },
        focus: { en: 'Vision-language learning and generation', zh: '视觉与语言表征学习、跨模态生成' },
      },
      {
        start: '2018-12', end: '2019-06',
        role: { en: 'Research Intern, Big Data Mining Group', zh: '大数据挖掘组研究实习生' },
        focus: { en: 'Semantic parsing and paraphrase generation', zh: '语义解析与复述生成' },
      },
    ],
  },
  {
    mark: 'momenta',
    organization: { en: 'Momenta', zh: 'Momenta' },
    positions: [{
      start: '2018-09', end: '2018-11',
      role: { en: 'R&D Intern, Mpilot', zh: 'Mpilot 研发实习生' },
      focus: { en: 'Lane change planning and driver interfaces', zh: '变道规划与人机交互界面' },
    }],
  },
];

export const education: Institution[] = [
  {
    mark: 'beihang',
    organization: { en: 'Beihang University', zh: '北京航空航天大学' },
    positions: [
      {
        start: '2020-09',
        role: { en: 'Joint PhD Program with Microsoft Research Asia', zh: '与微软亚洲研究院联合培养博士生' },
        focus: { en: 'Multimodal understanding and generation', zh: '多模态理解与生成' },
      },
      {
        start: '2016-09', end: '2020-07',
        role: { en: 'BS in Software Engineering', zh: '软件工程学士' },
      },
    ],
  },
];
