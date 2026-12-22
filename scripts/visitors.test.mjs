import assert from 'node:assert/strict';
import test from 'node:test';
import { cachedTotal, readVisitors } from '../src/lib/visitors.ts';

function browser() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test('concurrent tabs and refreshes share a claim, a second browser adds one', async t => {
  let value = 0;
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'no-referrer');
    assert.equal(options.cache, 'no-store');
    const action = url.split('/')[3];
    assert.equal(url, 'https://abacus.jasoncameron.dev/' + action + '/naykun.github.io/visitor-grains-v1');
    calls.push(action);
    if (action === 'hit') value++;
    return Response.json({value});
  });
  const first = browser();
  const [a,b] = await Promise.all([readVisitors(first), readVisitors(first)]);
  assert.deepEqual(a, {total: 1, first: true});
  assert.deepEqual(b, {total: 1, first: false});
  assert.equal(cachedTotal(first), 1);
  await readVisitors(browser());
  assert.deepEqual(await readVisitors(first), {total: 2, first: false});
  assert.deepEqual(calls, ['hit', 'get', 'hit', 'get']);
});

test('storage disabled or read-only never increments', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.match(url, /\/get\//);
    return Response.json({value: 7});
  });
  for (const storage of [undefined, {getItem(){throw Error()}}, {getItem:()=>null,setItem(){throw Error()}}]) {
    assert.deepEqual(await readVisitors(storage), {total: 7, first: false});
  }
});

test('rate limits allow retry, an interrupted response never replays a hit', async t => {
  const storage = browser();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    if (calls.length === 1) return new Response(null, {status:429});
    if (calls.length === 2) throw Error('lost response');
    return Response.json({value: 23});
  });
  await readVisitors(storage, true);
  await assert.rejects(readVisitors(storage, true), /lost response/);
  assert.equal(cachedTotal(storage), 0);
  assert.deepEqual(await readVisitors(storage, true), {total:23, first:false});
  assert.deepEqual(calls, ['/__visitors/hit', '/__visitors/hit', '/__visitors/get']);
});

test('invalid totals and server errors leave the last good snapshot intact', async t => {
  const storage = browser();
  let reply = Response.json({value: 14});
  t.mock.method(globalThis, 'fetch', async () => reply);
  await readVisitors(storage);
  for (const value of [-2, 0, null, {}, '22', 3.7, 1e30, undefined]) {
    reply = value === undefined ? new Response(null,{status:500}) : Response.json({value});
    assert.equal(await readVisitors(storage), undefined);
    assert.equal(cachedTotal(storage), 14);
  }
});
