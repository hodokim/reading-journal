// Loaded by the Playwright test server. Production uses the normal fetch.
const liveFetch = globalThis.fetch;
const published = new Map();
const sha = 'a'.repeat(40);

globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (url.hostname !== 'api.github.com') return liveFetch(input, init);
  if (!url.pathname.startsWith('/repos/test-owner/journal/')) throw new Error('Unexpected test repository.');
  if (url.pathname.includes('/git/ref/heads/')) return Response.json({ object: { sha } });
  if (url.pathname.endsWith('/commits')) return Response.json([{ sha }]);

  const slug = url.pathname.split('/').at(-1);
  if (init?.method === 'PUT') {
    if (published.has(slug)) return Response.json({}, { status: 422 });
    published.set(slug, JSON.parse(init.body).content);
    if (slug === 'lost-response.md') throw new Error('Simulated response loss');
    return Response.json({ commit: { sha } }, { status: 201 });
  }
  return published.has(slug)
    ? Response.json({ type: 'file', encoding: 'base64', content: published.get(slug) })
    : Response.json({}, { status: 404 });
};
