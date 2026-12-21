import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, parsePage } from './sync-scholar.mjs';

function page(start, id, more) {
  return `<div id="gsc_prf_in">Kun Yan</div>
    <table id="gsc_rsb_st"><tr>${['4,773', 4771, 17, 16, 20, 19].map(n=>'<td class="gsc_rsb_std">'+n+'</td>').join('')}</tr></table>
    <table><tbody id="gsc_a_b"><tr class="gsc_a_tr"><td>
    <a class="gsc_a_at" href="/citations?user=iq9o95wAAAAJ&amp;citation_for_view=iq9o95wAAAAJ:${id}">Text &amp; images</a>
    <div class="gs_gray">K Yan, L Ji</div><div class="gs_gray">arXiv preprint arXiv:2601.12345</div>
    </td><td><a class="gsc_a_ac gs_ibl" href="/scholar?cites=12345678901234567890">35</a></td>
    <td class="gsc_a_y"><span>2026</span></td></tr></tbody></table>
    <span id="gsc_a_nn">Articles ${start+1}&ndash;${start+1}</span>
    <button id="gsc_bpf_more" ${more ? '' : 'disabled'}>Show more</button>`;
}

test('collects all pages, lifetime stats and per-paper links', async () => {
  const data = await collect(async start => parsePage(page(start, 'p' + start, start === 0), start));
  assert.deepEqual(data.papers.map(p=>p.id), ['p0','p1']);
  assert.deepEqual([data.citations, data.hIndex, data.i10Index], [4773,17,20]);
  assert.equal(data.papers[0].title, 'Text & images');
  assert.equal(data.papers[0].citations, 35);
  assert.equal(data.papers[0].cites, '12345678901234567890');
});

test('rejects a challenge, missing rows, missing citation counts and a mismatched profile', () => {
  const html = page(0, 'entry', false);
  for (const text of ['<h1>Access denied</h1>', html.replace('gsc_a_tr',''), html.replace('gsc_a_ac',''), html.replace('Kun Yan','Other')]) {
    assert.throws(() => parsePage(text));
  }
});

test('rejects repeated entries across pages', async () => {
  await assert.rejects(collect(async start => parsePage(page(start, 'repeat', start === 0), start)), /Overlapping/);
});
