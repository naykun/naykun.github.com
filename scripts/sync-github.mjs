import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const file = new URL('../src/data/github-pins.json', import.meta.url);
const repoPattern = /^[\w-]+\/[\w.-]+$/;
const query = `query Pins($login: String!) {
  user(login: $login) {
    pinnedItems(first: 6, types: [REPOSITORY]) {
      nodes { ... on Repository { nameWithOwner stargazerCount description visibility } }
    }
  }
}`;

async function request(url, options) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    ...options,
  });
  if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
  return response;
}

function pin(repo, stars, description, visibility) {
  if (visibility !== 'PUBLIC' || !repoPattern.test(repo) || !Number.isSafeInteger(stars) || stars < 0)
    throw new Error('Invalid or non-public repository');
  return { repo, stars, description: description?.trim() || '' };
}

async function graphqlPins(login, token) {
  const response = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({query, variables: {login}}),
  });
  const result = await response.json();
  const nodes = result.data?.user?.pinnedItems?.nodes;
  if (result.errors?.length || !Array.isArray(nodes)) throw new Error('Incomplete GraphQL response');
  return nodes.map(r => pin(r.nameWithOwner, r.stargazerCount, r.description, r.visibility));
}

// Token-free local preview. Never treat GitHub's automatic popular list as pins.
async function publicPins(login) {
  const html = await (await request('https://github.com/' + login, {
    headers: { 'Accept-Language': 'en' },
  })).text();
  const section = html.match(/class="js-pinned-items-reorder-container">([\s\S]*?)<\/ol>/)?.[1];
  if (!section) throw new Error('GitHub profile section unavailable');
  if (/<h2[^>]*>\s*Popular repositories\b/i.test(section)) return [];
  if (!/<h2[^>]*>\s*Pinned\b/i.test(section)) throw new Error('Unrecognized GitHub profile');
  const items = section.split('class="pinned-item-list-item-content"').slice(1);
  if (!items.length || items.length > 6) throw new Error('Unexpected pin list');
  const repos = items.flatMap(item => {
    if (item.includes('href="https://gist.github.com/')) return [];
    const repo = item.match(/<a\s[^>]*?href="\/([^"]+)"[^>]*>[^<]*(?:<span[^>]*>[^<]*<\/span>)?<span class="repo">/)?.[1];
    if (!repo || !repoPattern.test(repo)) throw new Error('Unrecognized repository link');
    return [repo];
  });
  return Promise.all(repos.map(async repo => {
    const r = await (await request('https://api.github.com/repos/' + repo)).json();
    return pin(r.full_name, r.stargazers_count, r.description, r.visibility?.toUpperCase());
  }));
}

export async function loadPins(login, token) {
  if (!/^[a-z\d-]+$/i.test(login)) throw new Error('Invalid GitHub login');
  if (token) {
    try { return await graphqlPins(login, token); }
    catch (error) { console.warn(error.message + '. Trying the public profile.'); }
  }
  return publicPins(login);
}

async function sync() {
  const current = await readFile(file, 'utf8');
  const { login } = JSON.parse(current);
  const pins = await loadPins(login, process.env.PINS_GITHUB_TOKEN);
  const next = JSON.stringify({ login, pins }, null, 2) + '\n';
  if (current !== next) {
    const temp = new URL(file.href + '.' + process.pid + '.tmp');
    await writeFile(temp, next);
    await rename(temp, file);
  }
  console.log(`Synced ${pins.length} GitHub repositories for @${login}.`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  sync().catch(error => {
    console.warn('GitHub sync failed. Preserving the saved pins.', error.message);
    if (!process.argv.includes('--offline-ok')) process.exitCode = 1;
  });
}
