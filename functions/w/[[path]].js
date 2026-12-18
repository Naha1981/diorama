// One door for shared worlds.
//   /w/<payload>  a preview world carried in the link
//   /w/<slug>     a published world stored under the business's own name
// Counts the open, then sends the visitor into the world.
export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const key = Array.isArray(params.path) ? params.path.join('/') : (params.path || '');
  if (!key) return Response.redirect(url.origin + '/', 302);

  let payload = key;
  let counter = key;
  let asSlug = '';

  if (!key.startsWith('eyJ')) {
    try {
      const stored = env.DIORAMA_KV ? await env.DIORAMA_KV.get('b:' + key) : null;
      if (!stored) return Response.redirect(url.origin + '/', 302);
      payload = btoa(JSON.stringify(JSON.parse(stored))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      counter = 'slug:' + key;
      asSlug = key;
    } catch (e) {
      return Response.redirect(url.origin + '/', 302);
    }
  }

  try {
    if (env.DIORAMA_KV) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(counter));
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
      const k = 'c:' + hex;
      const current = parseInt((await env.DIORAMA_KV.get(k)) || '0', 10);
      await env.DIORAMA_KV.put(k, String(current + 1));
      const day = new Date().toISOString().slice(0, 10);
      const dk = 'd:' + hex + ':' + day;
      const dayCount = parseInt((await env.DIORAMA_KV.get(dk)) || '0', 10);
      await env.DIORAMA_KV.put(dk, String(dayCount + 1), { expirationTtl: 60 * 60 * 24 * 400 });
      await env.DIORAMA_KV.put('label:' + hex, counter);
    }
  } catch (e) {
    // counting must never block the world
  }

  const suffix = asSlug ? '?as=' + encodeURIComponent(asSlug) : '';
  return Response.redirect(url.origin + '/#/w/' + payload + suffix, 302);
}
