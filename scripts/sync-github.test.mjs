import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPins } from './sync-github.mjs';

const node = (nameWithOwner, stargazerCount) => ({
  nameWithOwner, stargazerCount, visibility: 'PUBLIC', description: null,
});

test('uses profile order, including zero stars, and accepts unpinning all repositories', async t => {
  const nodes = [node('owner/second', 0), node('owner/first', 400)];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(JSON.parse(options.body).variables.login, 'naykun');
    return Response.json({ data: { user: { pinnedItems: { nodes } } } });
  });
  assert.deepEqual(await loadPins('naykun', 'test'), [
    { repo: 'owner/second', stars: 0, description: '' },
    { repo: 'owner/first', stars: 400, description: '' },
  ]);
  nodes.length = 0;
  assert.deepEqual(await loadPins('naykun', 'test'), []);
});

test('reads full counts from the public API, not abbreviated profile counts', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://github.com/naykun') return new Response(
      '<div class="js-pinned-items-reorder-container"><h2>Pinned</h2><ol>' +
      '<li><div class="pinned-item-list-item-content"><a href="/org/demo">' +
      '<span class="owner">org/</span><span class="repo">demo</span></a>1.2k</div></li></ol></div>');
    assert.equal(url, 'https://api.github.com/repos/org/demo');
    return Response.json({ full_name: 'org/demo', stargazers_count: 1234, visibility: 'public', description: 'Demo' });
  });
  assert.deepEqual(await loadPins('naykun'), [{repo:'org/demo', stars:1234, description:'Demo'}]);
});

test('does not substitute popular repositories for pins or treat an outage as an empty list', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    new Response('<div class="js-pinned-items-reorder-container"><h2>Popular repositories</h2><ol></ol></div>'));
  assert.deepEqual(await loadPins('naykun'), []);
  mock.mock.mockImplementation(async () => new Response('Unavailable', {status:503}));
  await assert.rejects(loadPins('naykun'), /503/);
  mock.mock.mockImplementation(async () => new Response('<h1>Unavailable</h1>'));
  await assert.rejects(loadPins('naykun'), /unavailable/);
});
