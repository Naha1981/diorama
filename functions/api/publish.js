// Publishes a paid world under a short branded link. Body: {code, world:{n,t,c,k,w,h,d}}
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

function slugify(name) {
  return (name || 'world')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30) || 'world';
}

function clean(world) {
  const w = world || {};
  return {
    n: String(w.n || '').slice(0, 40),
    t: ['trade', 'guesthouse', 'salon', 'restaurant', 'gym', 'carwash', 'tour', 'venue', 'shop'].includes(w.t) ? w.t : 'shop',
    c: String(w.c || '').slice(0, 30),
    k: /^#[0-9a-f]{6}$/i.test(w.k || '') ? w.k : '#1f5c43',
    w: String(w.w || '').replace(/\D/g, '').slice(0, 15),
    h: (Array.isArray(w.h) ? w.h : []).map((x) => String(x).slice(0, 42)).filter(Boolean).slice(0, 3),
    d: w.d ? 1 : 0,
  };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DIORAMA_KV) return json({ error: 'no storage' }, 500);
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'bad body' }, 400);
  }
  const code = String(body.code || '').trim().toUpperCase();
  if (!/^DIORAMA-[A-Z0-9]{4,12}$/.test(code)) return json({ error: 'invalid code' }, 400);

  const codeKey = 'code:' + code;
  const state = await env.DIORAMA_KV.get(codeKey);
  if (state === null) return json({ error: 'unknown code' }, 403);
  if (state !== 'unused') return json({ error: 'code already used', slug: state.replace('used:', '') }, 409);

  const world = clean(body.world);
  if (!world.n) return json({ error: 'name required' }, 400);

  const base = slugify(world.n);
  let slug = base;
  for (let i = 2; i < 40; i++) {
    const taken = await env.DIORAMA_KV.get('b:' + slug);
    if (!taken) break;
    slug = base + '-' + i;
  }

  await env.DIORAMA_KV.put('b:' + slug, JSON.stringify(world));
  await env.DIORAMA_KV.put('slug:' + slug, JSON.stringify({ name: world.n, city: world.c, type: world.t, published: new Date().toISOString(), code }));
  await env.DIORAMA_KV.put(codeKey, 'used:' + slug);

  return json({ slug, url: new URL('/w/' + slug, request.url).toString() });
}
