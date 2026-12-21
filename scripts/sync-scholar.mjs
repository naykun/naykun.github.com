import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parse } from 'ultrahtml';
import { querySelector as one, querySelectorAll as all } from 'ultrahtml/selector';
import { decodeHTML } from 'entities';

const file = new URL('../src/data/scholar.json', import.meta.url);
const profile = 'iq9o95wAAAAJ';
const origin = 'https://scholar.google.com';
const text = node => node?.children ? node.children.map(text).join('') : decodeHTML(node?.value ?? '');
const clean = node => text(node).replace(/\s+/g, ' ').trim();
function count(node) {
  const value = clean(node).replaceAll(',', '');
  if (!/^\d+$/.test(value)) throw new Error('Invalid Scholar count');
  return Number(value);
}

export function parsePage(html, start = 0) {
  const page = parse(html);
  const rows = all(page, '#gsc_a_b .gsc_a_tr');
  const more = one(page, '#gsc_bpf_more');
  const range = clean(one(page, '#gsc_a_nn')).match(/(\d+)\s*[-–]\s*(\d+)/);
  if (clean(one(page, '#gsc_prf_in')) !== 'Kun Yan' || !rows.length || !more ||
      Number(range?.[1]) !== start + 1 || Number(range?.[2]) !== start + rows.length)
    throw new Error('Incomplete or unexpected Scholar page');
  const stats = all(page, '#gsc_rsb_st .gsc_rsb_std');
  if (stats.length !== 6) throw new Error('Missing Scholar metrics');
  const papers = rows.map(row => {
    const link = one(row, '.gsc_a_at');
    const key = new URL(decodeHTML(link?.attributes.href || ''), origin).searchParams.get('citation_for_view');
    const title = clean(link);
    if (!title || !key?.startsWith(profile + ':') || !/^[\w-]+$/.test(key.split(':')[1]))
      throw new Error('Unexpected publication');
    const [authors, source] = all(row, '.gs_gray').map(clean);
    const year = clean(one(row, '.gsc_a_y'));
    const cited = one(row, '.gsc_a_ac');
    if (!cited || (year && !/^\d{4}$/.test(year))) throw new Error('Incomplete publication');
    const cites = new URL(decodeHTML(cited.attributes.href || ''), origin).searchParams.get('cites');
    return {
      id: key.split(':')[1], title, authors, source, year: Number(year) || null,
      citations: clean(cited) ? count(cited) : 0,
      ...(/^\d+(,\d+)*$/.test(cites) && { cites }),
    };
  });
  return {
    citations: count(stats[0]), hIndex: count(stats[2]), i10Index: count(stats[4]),
    papers, more: !('disabled' in more.attributes),
  };
}

async function getPage(start) {
  const url = new URL('/citations', origin);
  url.search = new URLSearchParams({ user: profile, hl: 'en', pagesize: '100' });
  if (start) url.searchParams.set('cstart', String(start));
  const response = await fetch(url, {signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error('Scholar HTTP ' + response.status);
  const bytes = await response.arrayBuffer();
  const charset = response.headers.get('content-type')?.match(/charset=([\w-]+)/i)?.[1]
    ?? new TextDecoder().decode(bytes.slice(0,512)).match(/charset=([\w-]+)/i)?.[1] ?? 'utf-8';
  return parsePage(new TextDecoder(charset).decode(bytes), start);
}

export async function collect(fetchPage = getPage) {
  const { more, ...data } = await fetchPage(0);
  let next = more;
  while (next) {
    if (data.papers.length >= 2000) throw new Error('Unexpected pagination');
    const part = await fetchPage(data.papers.length);
    data.papers.push(...part.papers);
    next = part.more;
  }
  if (new Set(data.papers.map(p => p.id)).size !== data.papers.length)
    throw new Error('Overlapping Scholar pages');
  return data;
}

async function sync() {
  const data = await collect();
  const updated = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const snapshot = JSON.stringify({ profile, updated, ...data }, null, 2) + '\n';
  const saved = await readFile(file, 'utf8').catch(() => '');
  if (saved !== snapshot) {
    const tmp = new URL(file.href + '.' + process.pid + '.tmp');
    await writeFile(tmp, snapshot);
    await rename(tmp, file);
  }
  console.log(`Scholar: ${data.papers.length} entries, ${data.citations} citations (${updated}).`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  sync().catch(error => {
    console.warn('Scholar sync failed. Preserving the saved profile.', error.message);
    if (!process.argv.includes('--offline-ok')) process.exitCode = 1;
  });
}
