export const questions = [
  {
    key: 'gaze', label: 'Gaze', zh: '视线',
    question: 'Can a model tell what you’re looking at?',
    questionZh: '模型能看懂你的目光吗？',
    text: 'If you ask “What kind of bird is that?”, the word “that” only makes sense if we share your view. Voila-A uses gaze to connect a spoken question to a particular part of a scene.',
    textZh: '你问“那是什么鸟？”时，听者需要知道你正看向哪里。Voila-A 借助视线，将口头提问和画面中的具体位置联系起来。',
    papers: ['Voila-A:'],
  },
  {
    key: 'image', label: 'Generation', zh: '生成',
    question: 'How much of an image can words describe?',
    questionZh: '语言能描绘一幅画的多少细节？',
    text: 'A prompt might specify a moonlit forest, the angle of a wing, or the exact letters on a sign. The Qwen-Image reports explore how models turn those instructions into images and edits.',
    textZh: '一句提示词可以描述月下的森林、翅膀展开的角度，甚至招牌上的每一个字。Qwen-Image 系列报告探讨模型如何依照这些指令生成和编辑图像。',
    papers: ['Qwen-Image-2.0 Technical Report', 'Qwen-Image Technical Report'],
  },
  {
    key: 'panorama', label: 'Panorama', zh: '全景',
    question: 'What lies beyond the edge of a picture?',
    questionZh: '画面之外，还有什么？',
    text: 'Imagine turning all the way around in a forest. The last trees must meet the first ones without a visible seam. HORIZON studies how to generate a continuous panorama while controlling where each part of the scene belongs.',
    textZh: '想象你在森林中转了一圈，最后一棵树要与最初的景色自然衔接。HORIZON 探索如何在控制景物布局的同时，生成首尾相连的全景图。',
    papers: ['HORIZON:'],
  },
];
