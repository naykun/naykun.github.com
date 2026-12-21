import { qwenNotes } from '../data/qwen-notes';
import titles from '../data/titles.json';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import math from 'markdown-it-texmath';
import katex from 'katex';
const md = new MarkdownIt({ html: true, linkify: true }).use(math, { engine: katex, delimiters: 'dollars', katexOptions: { throwOnError: false } });
export function getLocalPosts() {
  return fs.readdirSync('_posts').filter(file => /\.md$/.test(file)).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join('_posts', file), 'utf8'));
    const filename = file.match(/^(\d{4})-(\d{2})-(\d{2})-(.*)\.md$/)!;
    const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date).slice(0, 10);
    // Jekyll uses frontmatter date, which can differ from the filename date.
    const slug = filename[4].replace(/\s+/g, '-');
    const url = '/' + date.replaceAll('-', '/') + '/' + slug + '.html';
    const localContent = content.replace(/https:\/\/(?:raw\.githubusercontent\.com\/naykun\/naykun\.github\.com\/master|github\.com\/naykun\/naykun\.github\.com\/raw\/master)\/_posts\//g, '/post-assets/');
    return { listed: data.listed !== false, en: data.titleEn || titles[slug as keyof typeof titles] || data.title, title: String(data.title), date, url, tags: Array.isArray(data.tags) ? data.tags : String(data.tags || '').split(/\s+/).filter(Boolean), html: md.render(localContent) };
  });
}

export function getPosts() {
  return [...qwenNotes, ...getLocalPosts().filter(post => post.listed)]
    .sort((a, b) => b.date.localeCompare(a.date));
}
