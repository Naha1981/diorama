// Admin: make order codes and see the published worlds. Needs the admin key.
//   /stats?key=...            click counts and labels
//   /stats?key=...&codes=5    mint 5 new order codes
export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const key = url.searchParams.get('key') || '';
  if (!env.STATS_KEY || key !== env.STATS_KEY) {
    return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });
  }
  if (!env.DIORAMA_KV) {
    return new Response(JSON.stringify({ error: 'no storage bound' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }

  const mint = parseInt(url.searchParams.get('codes') || '0', 10);
  if (mint > 0 && mint <= 50) {
    const codes = [];
    for (let i = 0; i < mint; i++) {
      const raw = [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(36).toUpperCase()).join('').replace(/[^A-Z0-9]/g, '').slice(0, 8).padEnd(6, 'X');
      const code = 'DIORAMA-' + raw;
      await env.DIORAMA_KV.put('code:' + code, 'unused');
      codes.push(code);
    }
    return new Response(JSON.stringify({ codes }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }

  const clicks = {};
  const taps = {};
  const tapDays = {};
  const labels = {};
  const days = {};
  const published = [];
  let cursor;
  do {
    const page = await env.DIORAMA_KV.list({ cursor });
    for (const k of page.keys) {
      if (k.name.startsWith('c:')) {
        clicks[k.name.slice(2)] = parseInt((await env.DIORAMA_KV.get(k.name)) || '0', 10);
      } else if (k.name.startsWith('tlabel:')) {
        labels['tap:' + k.name.slice(7)] = await env.DIORAMA_KV.get(k.name);
      } else if (k.name.startsWith('td:')) {
        const [, hash, day] = k.name.split(':');
        if (!tapDays[day]) tapDays[day] = {};
        tapDays[day][hash] = parseInt((await env.DIORAMA_KV.get(k.name)) || '0', 10);
      } else if (k.name.startsWith('t:')) {
        taps[k.name.slice(2)] = parseInt((await env.DIORAMA_KV.get(k.name)) || '0', 10);
      } else if (k.name.startsWith('label:')) {
        labels[k.name.slice(6)] = await env.DIORAMA_KV.get(k.name);
      } else if (k.name.startsWith('d:')) {
        const [, hash, day] = k.name.split(':');
        if (!days[day]) days[day] = {};
        days[day][hash] = parseInt((await env.DIORAMA_KV.get(k.name)) || '0', 10);
      } else if (k.name.startsWith('slug:')) {
        published.push({ slug: k.name.slice(5), ...JSON.parse((await env.DIORAMA_KV.get(k.name)) || '{}') });
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  return new Response(JSON.stringify({ published, clicks, taps, labels, byDay: days, tapsByDay: tapDays }, null, 2), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
