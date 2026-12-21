import snapshot from './scholar.json';
import curated from './publications.json';

const { profile, papers: entries, ...metrics } = snapshot;
const url = 'https://scholar.google.com/citations?user=' + profile;
export const scholar = { ...metrics, url: url + '&hl=zh-CN', name: 'Kun Yan' };

// Scholar sometimes lists a preprint twice, with a trailing year or different punctuation.
const key = (title: string) => title.toLowerCase().replace(/,\s*(19|20)\d{2}$/, '').replace(/[^\p{L}\p{N}]/gu, '');
const edits = new Map(curated.map((paper, index) => [key(paper.title), { ...paper, index }]));
const unique = new Map<string, typeof entries[number]>();
for (const entry of entries) {
  const id = key(entry.title) || entry.id;
  const existing = unique.get(id);
  if (!existing || existing.citations < entry.citations) unique.set(id, entry);
}

export const papers = [...unique.entries()].map(([id, entry]) => {
  const edit = edits.get(id);
  const details = url + '&view_op=view_citation&citation_for_view=' + profile + ':' + entry.id;
  const arxiv = entry.source?.match(/arxiv:\s*(\d{4}\.\d{4,5})/i)?.[1];
  return {
    title: edit?.title ?? entry.title,
    year: edit?.year ?? entry.year,
    authors: edit?.authors ?? entry.authors,
    venue: edit?.venue ?? (arxiv ? 'arXiv' : entry.source?.split(',')[0] || 'Google Scholar'),
    url: edit?.url ?? (arxiv ? 'https://arxiv.org/abs/' + arxiv : details),
    citations: entry.citations,
    citedBy: entry.cites ? 'https://scholar.google.com/scholar?cites=' + entry.cites : details,
    index: edit?.index ?? -1,
  };
}).sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.index - b.index);
