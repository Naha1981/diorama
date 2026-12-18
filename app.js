import { createWorld } from './world.js';

const CONTACT_NUMBER = '27612980377'; // NahaLabs orders
const TYPES = [
  { id: 'trade', label: 'Trades & services', icon: 'M4 20h16M6 20V9l6-4 6 4v11M9 20v-5h6v5', hints: ['What we fix', 'Our team', 'Call-out areas'] },
  { id: 'guesthouse', label: 'Guest house', icon: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6', hints: ['Our rooms', 'The pool', 'Braai area'] },
  { id: 'salon', label: 'Salon & spa', icon: 'M6 6l12 12M18 6L6 18M9 4a2 2 0 100 4 2 2 0 000-4zM15 16a2 2 0 100 4 2 2 0 000-4z', hints: ['Our chairs', 'Walk-ins welcome', 'Prices'] },
  { id: 'restaurant', label: 'Restaurant', icon: 'M7 3v8a2 2 0 004 0V3M9 11v10M17 3c-1.5 2-2 3.5-2 5s.5 2 2 2v11', hints: ['The menu', 'Our tables', 'Order for collection'] },
  { id: 'gym', label: 'Gym', icon: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10', hints: ['The floor', 'Weights', 'Treadmills'] },
  { id: 'carwash', label: 'Car wash', icon: 'M12 4c3 4 5 6.5 5 9a5 5 0 01-10 0c0-2.5 2-5 5-9z', hints: ['Our bays', 'Valet inside', 'Water tanks'] },
  { id: 'tour', label: 'Tours', icon: 'M3 18l6-11 4 7 3-4 5 8z', hints: ['Where we go', 'Our vehicle', 'The viewpoint'] },
  { id: 'venue', label: 'Venue', icon: 'M4 20V8l8-4 8 4v12M9 20v-5h6v5M8 11h2M14 11h2', hints: ['The hall', 'The marquee', 'Parking'] },
  { id: 'shop', label: 'Shop', icon: 'M5 8h14l-1.2 12H6.2L5 8zM9 8V6a3 3 0 016 0v2', hints: ['What we sell', 'Our counter', 'Fresh stock'] },
];
const COLOURS = ['#1f5c43', '#b4552f', '#2f4a7a', '#6b3b5c', '#b98a2e', '#333a40'];

const DEMO = {
  n: 'Diepkloof Guest House',
  t: 'guesthouse',
  c: 'Soweto',
  k: '#1f5c43',
  w: '27612980377',
  h: ['Six quiet rooms', 'Pool and braai', 'Safe parking'],
  d: 0,
};

const state = { worldKey: '', world: { ...DEMO, n: '', c: '', w: '', h: ['', '', ''], t: 'trade', k: COLOURS[0], d: 0 } };

/* ---------- encoding ---------- */
function encode(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = new Uint8Array([...bin].map((c) => c.charCodeAt(0)));
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    return {
      n: String(obj.n || '').slice(0, 40),
      t: TYPES.some((t) => t.id === obj.t) ? obj.t : 'shop',
      c: String(obj.c || '').slice(0, 30),
      k: /^#[0-9a-f]{6}$/i.test(obj.k || '') ? obj.k : COLOURS[0],
      w: String(obj.w || '').replace(/[^\d]/g, '').slice(0, 15),
      h: (Array.isArray(obj.h) ? obj.h : []).map((x) => String(x).slice(0, 42)).slice(0, 3),
      d: obj.d ? 1 : 0,
    };
  } catch (e) { return null; }
}

/* ---------- helpers ---------- */
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
function svgIcon(path) {
  return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}
function waLink(number, text) {
  const n = (number || '').replace(/\D/g, '');
  if (!n) return null;
  const intl = n.startsWith('0') ? '27' + n.slice(1) : n;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}
function typeLabel(id) { const t = TYPES.find((x) => x.id === id); return t ? t.label : 'Business'; }

/* ---------- routing ---------- */
const views = { home: $('#view-home'), build: $('#view-build'), world: $('#view-world'), published: $('#view-published') };
let heroWorld = null;
let buildWorld = null;
let liveWorld = null;

function show(name) {
  Object.entries(views).forEach(([k, v]) => { v.hidden = k !== name; });
  document.body.classList.toggle('locked', name === 'world');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

function route() {
  let hash = location.hash || '#/';
  let asSlug = '';
  const q = hash.indexOf('?as=');
  if (q > -1) { asSlug = decodeURIComponent(hash.slice(q + 4)); hash = hash.slice(0, q); }
  let [path, arg] = hash.replace(/^#/, '').split('/').filter(Boolean);
  const p = location.pathname.split('/').filter(Boolean);
  if (!path && p[0] === 'w' && p[1]) { path = 'w'; arg = p[1]; }
  if (path === 'build') { openBuild(); return; }
  if (path === 'w' && arg) { openWorld(arg === 'demo' ? DEMO : decode(arg), asSlug || arg); return; }
  if (path === 'done') { return; }
  openHome();
}

function openHome() {
  show('home');
  if (liveWorld) { liveWorld.dispose(); liveWorld = null; }
  if (!heroWorld) {
    heroWorld = createWorld($('#heroCanvas'), DEMO, { reach: 10.8, phi: 0.88 });
    if (!heroWorld) fallback($('#heroCanvas'));
  }
}

function fallback(host) {
  host.innerHTML = '<div style="display:grid;place-items:center;height:100%;padding:24px;text-align:center;color:#3d4a43;font-size:14px">This phone cannot show the 3D world. Everything else works.</div>';
}

/* ---------- builder ---------- */
function openBuild() {
  show('build');
  renderForm();
  if (!buildWorld) {
    buildWorld = createWorld($('#buildCanvas'), state.world, { reach: 10.4, phi: 0.86 });
    if (!buildWorld) fallback($('#buildCanvas'));
  } else {
    buildWorld.update(state.world);
  }
}

let buildTimer = 0;
function touchBuild() {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(() => {
    if (buildWorld) buildWorld.update(state.world);
    saveDraft();
  }, 140);
}

function saveDraft() {
  try { localStorage.setItem('diorama.world', JSON.stringify(state.world)); } catch (e) {}
}
function loadDraft() {
  try {
    const raw = localStorage.getItem('diorama.world');
    if (raw) {
      const d = JSON.parse(raw);
      state.world = { ...state.world, ...d, h: (d.h || []).concat(['', '', '']).slice(0, 3) };
    }
  } catch (e) {}
}

function renderForm() {
  const w = state.world;
  $('#f-name').value = w.n;
  $('#f-city').value = w.c;
  $('#f-whatsapp').value = w.w;

  const typeBox = $('#f-type');
  typeBox.innerHTML = '';
  TYPES.forEach((t) => {
    const b = el('button', 'chip' + (w.t === t.id ? ' on' : ''), `${svgIcon(t.icon)}<span>${t.label}</span>`);
    b.type = 'button';
    b.addEventListener('click', () => {
      w.t = t.id;
      const hints = t.hints;
      w.h = hints.map((h, i) => w.h[i] && w.h[i].trim() ? w.h[i] : h);
      renderForm();
      touchBuild();
    });
    typeBox.appendChild(b);
  });

  const sw = $('#f-colour');
  sw.innerHTML = '';
  COLOURS.forEach((c) => {
    const b = el('button', 'swatch' + (w.k === c ? ' on' : ''));
    b.type = 'button';
    b.style.background = c;
    b.setAttribute('aria-label', 'Colour ' + c);
    b.addEventListener('click', () => { w.k = c; renderForm(); touchBuild(); });
    sw.appendChild(b);
  });

  const hl = $('#f-highlights');
  hl.innerHTML = '';
  const suggestions = (TYPES.find((t) => t.id === w.t) || TYPES[0]).hints;
  for (let i = 0; i < 3; i++) {
    const row = el('div', 'highlight-row');
    const input = el('input');
    input.type = 'text';
    input.maxLength = 42;
    input.placeholder = suggestions[i] || 'Something to show';
    input.value = w.h[i] || '';
    input.addEventListener('input', () => { w.h[i] = input.value; touchBuild(); });
    row.appendChild(input);
    hl.appendChild(row);
  }

  const light = $('#f-light');
  [...light.children].forEach((b) => b.classList.toggle('on', String(w.d) === b.dataset.dusk));
}

function bindForm() {
  $('#f-name').addEventListener('input', (e) => { state.world.n = e.target.value; touchBuild(); });
  $('#f-city').addEventListener('input', (e) => { state.world.c = e.target.value; touchBuild(); });
  $('#f-whatsapp').addEventListener('input', (e) => { state.world.w = e.target.value; touchBuild(); });
  $('#f-light').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.world.d = Number(b.dataset.dusk);
    [...$('#f-light').children].forEach((x) => x.classList.toggle('on', x === b));
    touchBuild();
  });
  $('#publish').addEventListener('click', () => {
    const w = state.world;
    if (!w.n.trim()) { $('#f-name').focus(); $('#f-name').style.borderColor = '#c0553d'; return; }
    const payload = { n: w.n.trim(), t: w.t, c: w.c.trim(), k: w.k, w: (w.w || '').replace(/\D/g, ''), h: w.h.map((x) => (x || '').trim()).filter(Boolean), d: w.d ? 1 : 0 };
    const base = location.pathname.replace(/[^/]*$/, '');
    const url = base === '/'
      ? `${location.origin}/w/${encode(payload)}`
      : `${location.origin}${base}#/w/${encode(payload)}`;
    showPublished(url, payload);
  });
}

/* ---------- published ---------- */
function showPublished(url, payload) {
  show('published');
  $('#share-link').value = url;
  $('#open-world').href = url;
  $('#copy-link').onclick = async () => {
    try { await navigator.clipboard.writeText(url); $('#copy-link').textContent = 'Copied'; setTimeout(() => { $('#copy-link').textContent = 'Copy'; }, 1600); } catch (e) { $('#share-link').select(); }
  };
  const shareText = `Have a look at ${payload.n || 'our business'}: ${url}`;
  const wa = waLink('', '');
  $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const order = waLink(CONTACT_NUMBER, `Hi NahaLabs, I built a Diorama world for my business and want it published under my own name (R249). Here it is: ${url}`);
  $('#order-link').href = order || '#';
  $('#edit-again').onclick = () => { location.hash = '#/build'; };

  const claim = $('#claim');
  const hasApi = !/github\.io$/.test(location.hostname);
  claim.hidden = !hasApi;
  $('#claim-btn').onclick = async () => {
    const code = $('#code').value.trim().toUpperCase();
    const msg = $('#claim-msg');
    if (!code) { $('#code').focus(); return; }
    msg.textContent = 'Publishing…';
    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, world: payload }),
      });
      const out = await res.json();
      if (res.ok && out.url) {
        msg.innerHTML = `Live at <a href="${out.url}">${out.url.replace(/^https?:\/\//, '')}</a> — that is the link to send.`;
        $('#share-link').value = out.url;
        $('#open-world').href = out.url;
      } else if (res.status === 409 && out.slug) {
        msg.textContent = 'That code has already published a world. Use a new code, or send the link you already have.';
      } else {
        msg.textContent = out.error === 'invalid code' || out.error === 'unknown code'
          ? 'That code is not one of ours. Check it against the code in your order message.'
          : 'That did not go through. Try again, or send the order message on WhatsApp.';
      }
    } catch (e) {
      msg.textContent = 'That did not go through. Try again, or send the order message on WhatsApp.';
    }
  };
}

/* ---------- world view ---------- */
function openWorld(world, key) {
  if (!world) { location.hash = '#/'; return; }
  show('world');
  if (heroWorld) { heroWorld.dispose(); heroWorld = null; }
  if (buildWorld) { buildWorld.dispose(); buildWorld = null; }
  if (liveWorld) { liveWorld.dispose(); liveWorld = null; }

  $('#w-name').textContent = world.n || 'Your business';
  const meta = [world.c, typeLabel(world.t)].filter(Boolean).join(' · ');
  $('#w-meta').textContent = meta;

  const wa = waLink(world.w, `Hi ${world.n || ''}, I saw your world on Diorama and I would like to know more.`);
  const btn = $('#w-whatsapp');
  const canCount = !/github\.io$/.test(location.hostname) && key && key !== 'demo';
  if (wa && canCount) { btn.href = `${location.origin}/q/${key}`; btn.hidden = false; }
  else if (wa) { btn.href = wa; btn.hidden = false; }
  else { btn.hidden = true; }

  const chips = $('#w-chips');
  chips.innerHTML = '';
  const hits = (world.h || []).filter(Boolean);
  hits.forEach((h, i) => {
    const b = el('button', 'wchip', h);
    b.type = 'button';
    b.addEventListener('click', () => openSheet(i, h));
    chips.appendChild(b);
  });
  chips.hidden = hits.length === 0;

  $('#w-share').onclick = async () => {
    const url = location.href;
    if (navigator.share) { try { await navigator.share({ title: world.n || 'Diorama', url }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(url); $('#w-share').textContent = 'Copied'; setTimeout(() => { $('#w-share').textContent = 'Share'; }, 1600); } catch (e) {}
  };

  const sheet = $('#sheet');
  sheet.hidden = true;
  $('#sheet-close').onclick = () => { sheet.hidden = true; };
  function openSheet(i, title) {
    $('#sheet-title').textContent = title;
    $('#sheet-body').textContent = wa ? `Ask ${world.n || 'them'} about this on WhatsApp.` : 'Message the business to find out more.';
    sheet.hidden = false;
    sheet.dataset.index = i;
  }

  liveWorld = createWorld($('#worldCanvas'), world, {
    reach: 9.8,
    phi: 0.8,
    onTap: (i) => {
      const label = (world.h || [])[i] || 'Look here';
      openSheet(i, label);
    },
  });
  if (!liveWorld) fallback($('#worldCanvas'));
}

/* ---------- boot ---------- */
loadDraft();
bindForm();
window.addEventListener('hashchange', route);
route();

// keep canvases sized when returning from the world view
window.addEventListener('resize', () => {
  if (!views.home.hidden && !heroWorld) { heroWorld = createWorld($('#heroCanvas'), DEMO, { reach: 10.8, phi: 0.88 }); }
});
