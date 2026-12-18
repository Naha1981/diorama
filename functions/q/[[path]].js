// Counts a WhatsApp tap, then forwards the visitor to the business's WhatsApp.
//   /q/<slug>     a published world
//   /q/<payload>  a preview world carried in the link
export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const key = Array.isArray(params.path) ? params.path.join('/') : (params.path || '');
  if (!key) return Response.redirect(url.origin + '/', 302);

  let world = null;
  try {
    if (key.startsWith('eyJ')) {
      const b64 = key.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64);
      const bytes = new Uint8Array([...bin].map((c) => c.charCodeAt(0)));
      world = JSON.parse(new TextDecoder().decode(bytes));
    } else if (env.DIORAMA_KV) {
      const stored = await env.DIORAMA_KV.get('b:' + key);
      if (stored) world = JSON.parse(stored);
    }
  } catch (e) {
    world = null;
  }

  const digits = String((world && world.w) || '').replace(/\D/g, '');
  if (!digits) return Response.redirect(url.origin + '/#/w/' + key, 302);
  const number = digits.startsWith('0') ? '27' + digits.slice(1) : digits;
  const name = String((world && world.n) || '').slice(0, 40);

  try {
    if (env.DIORAMA_KV) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('tap:' + key));
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
      const k = 't:' + hex;
      const current = parseInt((await env.DIORAMA_KV.get(k)) || '0', 10);
      await env.DIORAMA_KV.put(k, String(current + 1));
      const day = new Date().toISOString().slice(0, 10);
      const dk = 'td:' + hex + ':' + day;
      const dayCount = parseInt((await env.DIORAMA_KV.get(dk)) || '0', 10);
      await env.DIORAMA_KV.put(dk, String(dayCount + 1), { expirationTtl: 60 * 60 * 24 * 400 });
      await env.DIORAMA_KV.put('tlabel:' + hex, key);
    }
  } catch (e) {
    // counting must never block the tap
  }

  const text = `Hi ${name}, I saw your world on Diorama and I would like to know more.`;
  return Response.redirect('https://wa.me/' + number + '?text=' + encodeURIComponent(text), 302);
}
