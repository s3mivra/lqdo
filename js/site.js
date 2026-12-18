// LQDO site script, shared by every page. Each block only runs where its markup exists.
{
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Each flavor carries its own page palette, taken from the syrup: ground, ink, field.
  // Colors sampled from the product photo. Claims are the ones printed on each label.
  const FLAVORS = [
    { name: 'Raspberry', pack: 'bottle', fill: 0.99, theme: '#fbf3f4',
      color: '#da1221', field: '#c8143f', labelImg: 'img/label-raspberry.webp', ground: 'oklch(97.5% .012 15)', groundEve: 'oklch(18% .035 15)', themeEve: '#22101a', drink: '#f08aa0',
      label: { title: 'RASPBERRY SYRUP', badges: ['REAL\nFRUIT', 'NO ARTIFICIAL\nCOLORS', 'MIXES\nEASILY'], color: '#c8143f' },
      powderDesc: 'Raspberry drink powder in a 1 kg pouch, the same flavor as the syrup. Mix it into milk, water or a blended drink.',
      desc: 'Raspberry syrup made with real fruit and no artificial colors. It mixes easily, so a pump or two colors a soda, iced tea or cocktail.' },
    { name: 'Vanilla', pack: 'bottle', fill: 0.99, theme: '#fcf6ef',
      color: '#f69406', field: '#a65a06', labelImg: 'img/label-vanilla.webp', ground: 'oklch(97.8% .012 70)', groundEve: 'oklch(18% .03 60)', themeEve: '#211810', drink: '#e9c79d',
      label: { title: 'VANILLA SYRUP', badges: ['NATURAL\nFLAVOR', 'VERSATILE\nUSE', 'BARISTA\nREADY'], color: '#d07a12' },
      powderDesc: 'Vanilla drink powder in a 1 kg pouch, the same flavor as the syrup. Mix it into milk, water or a blended drink.',
      desc: 'Vanilla syrup with natural flavor. It is barista ready for lattes and versatile enough for cold drinks.' },
    { name: 'Lime', pack: 'bottle', fill: 0.99, theme: '#f7f9ef',
      color: '#a7c903', field: '#4c770d', labelImg: 'img/label-lime.webp', ground: 'oklch(97.8% .015 120)', groundEve: 'oklch(18% .03 125)', themeEve: '#161e10', drink: '#d6eb9a',
      label: { title: 'LIME SYRUP', badges: ['REAL\nCITRUS', 'NO ARTIFICIAL\nFLAVORS', 'PERFECT\nFOR DRINKS'], color: '#6a9a1b' },
      powderDesc: 'Lime drink powder in a 1 kg pouch, the same flavor as the syrup. Mix it into water, soda or a blended drink.',
      desc: 'Lime syrup made with real citrus and no artificial flavors, for sodas, coolers and cocktails.' },
  ];

  const PRODUCTS = [
    { n: 'Raspberry syrup', t: 'syrup', s: '100 cl bottle', c: '#c8143f', claims: 'Real fruit · No artificial colors' },
    { n: 'Vanilla syrup', t: 'syrup', s: '100 cl bottle', c: '#a65a06', claims: 'Natural flavor · Barista ready' },
    { n: 'Lime syrup', t: 'syrup', s: '100 cl bottle', c: '#4c770d', claims: 'Real citrus · No artificial flavors' },
    { n: 'Raspberry powder', t: 'powder', s: '1 kg pouch', c: '#c8143f', claims: 'Drink powder · Same flavor as the syrup' },
    { n: 'Vanilla powder', t: 'powder', s: '1 kg pouch', c: '#a65a06', claims: 'Drink powder · Same flavor as the syrup' },
    { n: 'Lime powder', t: 'powder', s: '1 kg pouch', c: '#4c770d', claims: 'Drink powder · Same flavor as the syrup' },
  ];
  // Which pack this page shows in 3D: set on <body data-pack>.
  const PAGE_PACK = document.body.dataset.pack || 'bottle';

  // ---------- Pack silhouettes, one scale for all so the shelf compares sizes ----------
  let uid = 0;
  const packSVG = (p, h = 190) => {
    const id = `pk${uid++}`;
    const sc = h / 200;
    if (p.s.includes('bottle') || p.s.includes('glass')) {
      // LQDO bottle, traced from the product photo (same outline as the 3D model).
      const sc = h / 305.1;
      const d = 'M47.38 25.55 L48.25 26.29 L47.88 27.78 L47.75 30.02 L47.75 56.31 L48.87 60.03 L49.61 62.26 L49.98 63.01 L50.85 63.75 L52.47 64.5 L55.07 65.24 L56.93 65.98 L58.91 66.73 L60.65 67.47 L61.77 68.22 L63.13 69.71 L63.63 70.45 L63.88 71.94 L64.0 74.17 L64.0 300.65 L63.26 304.12 L61.27 305.12 L2.73 305.12 L0.74 304.12 L0.0 300.65 L0.0 74.17 L0.12 71.94 L0.37 70.45 L0.87 69.71 L2.23 68.22 L3.35 67.47 L5.09 66.73 L7.07 65.98 L8.93 65.24 L11.53 64.5 L13.15 63.75 L14.02 63.01 L14.39 62.26 L15.13 60.03 L16.25 56.31 L16.25 30.02 L16.12 27.78 L15.75 26.29 L16.62 25.55 Z';
      return `<svg viewBox="0 0 64 305.1" width="${64 * sc}" height="${305.1 * sc}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="64" height="305.1" fill="var(--surface)"/><rect y="65.5" width="64" height="305.1" fill="${esc(p.c)}"/></g><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 0h36v25.6H14Z" transform="translate(0 0)" fill="#111"/><path d="M10 75.9h44v188.0l-22 6l-22 -6Z" fill="#fbfaf7" stroke="${esc(p.c)}" stroke-width="1.2"/></svg>`;
    }
    if (p.s.includes('pouch')) {
      // 1 kg stand-up pouch, drawn at the same scale as the bottle beside it.
      const ps = h / 305.1, W = 132, H = 222;
      const body = 'M8 14 H124 V180 Q126 214 112 220 H20 Q6 214 8 180 Z';
      return `<svg viewBox="0 0 ${W} ${H}" width="${W * ps}" height="${H * ps}" aria-hidden="true"><path d="${body}" fill="${esc(p.c)}"/><path d="M8 4 H124 V16 H8Z" fill="${esc(p.c)}"/><path d="M8 4 H124 V16 H8Z" fill="#000" fill-opacity=".18"/><line x1="8" y1="26" x2="124" y2="26" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/><path d="M28 44 H104 V176 L66 186 L28 176 Z" fill="#fbfaf7"/><path d="M28 150 L66 142 L104 150 V176 L66 186 L28 176Z" fill="${esc(p.c)}"/><rect x="58" y="56" width="16" height="24" rx="2" fill="none" stroke="${esc(p.c)}" stroke-width="2"/><rect x="40" y="96" width="52" height="9" rx="1" fill="var(--ink)"/><rect x="48" y="110" width="36" height="4" rx="1" fill="var(--ink)" fill-opacity=".6"/><path d="M4 4 V180 Q4 216 20 222 H112 Q128 216 128 180 V4" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/><path d="M4 4 H128" stroke="var(--ink)" stroke-width="2"/></svg>`;
    }
    if (p.s.includes('tin')) {
      return `<svg viewBox="0 0 120 112" width="${120 * sc}" height="${112 * sc}" aria-hidden="true"><defs><clipPath id="${id}"><rect x="6" y="12" width="108" height="98" rx="6"/></clipPath></defs><g clip-path="url(#${id})"><rect width="120" height="112" fill="var(--surface)"/><g class="fill" style="--rest:40%;--full:8%"><rect width="120" height="112" fill="${esc(p.c)}"/></g></g><rect x="6" y="12" width="108" height="98" rx="6" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="2" y="2" width="116" height="14" rx="4" fill="var(--ink)"/><rect x="18" y="52" width="84" height="30" rx="3" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/></svg>`;
    }
    const d = 'M10 6h80l6 160c0 8-6 14-14 14H18c-8 0-14-6-14-14Z';
    return `<svg viewBox="0 0 100 182" width="${100 * sc}" height="${182 * sc}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="100" height="182" fill="var(--surface)"/><g class="fill" style="--rest:48%;--full:12%"><rect width="100" height="182" fill="${esc(p.c)}"/></g></g><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2"/><line x1="12" y1="22" x2="88" y2="22" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/><rect x="22" y="96" width="56" height="30" rx="3" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"/></svg>`;
  };

  // ---------- Flavor switching: a liquid wipe floods the screen and repaints the page ----------
  const wipe = $('#wipePath');
  const easeIO = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const lerp = (a, b, k) => a + (b - a) * k;
  const tween = (dur, fn) => new Promise(res => {
    const s = performance.now();
    const f = (n) => { const k = Math.min(1, (n - s) / dur); fn(easeIO(k)); k < 1 ? requestAnimationFrame(f) : res(); };
    requestAnimationFrame(f);
  });
  async function liquidWipe(color, mid) {
    if (reduce) { mid(); return; }
    root.style.setProperty('--wipe', color);
    await tween(520, k => {
      const top = lerp(100, -20, k), b = Math.sin(k * Math.PI) * 18;
      wipe.setAttribute('d', `M0 100 V${top + b * .4} C30 ${top - b} 70 ${top + b} 100 ${top - b * .3} V100 Z`);
    });
    mid();
    await tween(440, k => {
      const bot = lerp(120, -10, k), b = Math.sin(k * Math.PI) * 18;
      wipe.setAttribute('d', `M0 -10 V${bot - b * .3} C30 ${bot + b} 70 ${bot - b} 100 ${bot + b * .4} V-10 Z`);
    });
    wipe.setAttribute('d', 'M0 100 V100 H100 V100Z');
  }

  const FLAVOR_KEY = 'lqdo-flavor';
  // The flavor picked on one page carries to the next, without the wipe.
  const startFlavor = (() => { try { return Math.max(0, FLAVORS.findIndex(f => f.name === sessionStorage.getItem(FLAVOR_KEY))); } catch { return 0; } })();
  const flavorsEl = $('#flavors');
  if (flavorsEl) flavorsEl.innerHTML = FLAVORS.map((f, i) => `<button class="flavor" type="button" data-i="${i}" aria-pressed="${i === startFlavor}" style="--sw:${f.color}"><i></i>${esc(f.name)}</button>`).join('');
  // ---------- Evening mode: darker grounds for bars, remembered per browser ----------
  const THEME_KEY = 'lqdo-theme';
  const isEvening = () => root.dataset.theme === 'evening';
  let currentFlavor = null;
  const applyFlavor = (f) => {
    currentFlavor = f;
    const eve = isEvening();
    for (const [k, v] of Object.entries({ ground: eve ? f.groundEve : f.ground, color: f.color, field: f.field })) root.style.setProperty(`--${k}`, v);
    $('meta[name=theme-color]').content = eve ? f.themeEve : f.theme;
    const desc = $('#flavorDesc');
    if (desc) desc.textContent = PAGE_PACK === 'pouch' ? f.powderDesc : f.desc;
    try { sessionStorage.setItem(FLAVOR_KEY, f.name); } catch { /* storage unavailable */ }
    dispatchEvent(new CustomEvent('lqdo:flavor', { detail: { color: f.color, field: f.field, drink: f.drink, fill: f.fill, label: f.label, labelImg: f.labelImg, pack: PAGE_PACK, name: f.name } }));
  };
  const setTheme = (eve) => {
    root.dataset.theme = eve ? 'evening' : 'day';
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch { /* storage unavailable */ }
    const t = $('#themeToggle');
    if (t) { t.setAttribute('aria-pressed', String(eve)); t.title = eve ? 'Switch to daytime' : 'Switch to evening'; }
    if (currentFlavor) applyFlavor(currentFlavor);
    dispatchEvent(new CustomEvent('lqdo:theme', { detail: { evening: eve } }));
  };
  $('#themeToggle')?.addEventListener('click', () => setTheme(!isEvening()));
  $('#themeToggle')?.setAttribute('aria-pressed', String(isEvening()));
  // Follow the system setting live, until the visitor picks a mode themselves.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch { /* ignore */ }
    if (!saved) { setTheme(e.matches); try { localStorage.removeItem(THEME_KEY); } catch { /* ignore */ } }
  });
  let busy = false;
  // Wait a frame so the 3D module has its listener before the first flavor event.
  requestAnimationFrame(() => applyFlavor(FLAVORS[startFlavor]));
  flavorsEl?.addEventListener('click', async (e) => {
    const b = e.target.closest('.flavor');
    if (!b || busy || b.getAttribute('aria-pressed') === 'true') return;
    busy = true;
    $$('.flavor', flavorsEl).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const f = FLAVORS[+b.dataset.i];
    await liquidWipe(f.color, () => applyFlavor(f));
    busy = false;
  });

  // ---------- Kinetic marquee: the range by name, speeds and leans with scroll ----------
  if ($('#marquee')) {
    const track = $('#marquee');
    const names = ['Raspberry', 'Vanilla', 'Lime', 'Crafted in the Philippines'];
    track.innerHTML = [...names, ...names].map(n => `<span>${esc(n)}</span>`).join('');
    let mx = 0, vel = 0, lastY = scrollY, ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { vel += (scrollY - lastY) * .15; lastY = scrollY; ticking = false; });
    }, { passive: true });
    const marqueeTick = () => {
      if (!document.hidden) {
        vel *= .92;
        mx -= .8 + Math.abs(vel) * .5;
        const half = track.scrollWidth / 2;
        if (-mx >= half) mx += half;
        track.style.transform = `translate3d(${mx}px,0,0) skewX(${Math.max(-10, Math.min(10, -vel * .35))}deg)`;
      }
      requestAnimationFrame(marqueeTick);
    };
    if (!reduce) requestAnimationFrame(marqueeTick);
  }

  // ---------- Drip edges ----------
  if ($('#dripTop')) {
    // Seeded so the edges are stable between visits.
    const rand = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    // Surface edge: one long, low swell, like syrup settling in a glass.
    const surface = () => {
      let d = 'M0 0 H1440 V30 ';
      for (let x = 1440; x >= 0; x -= 24) d += `L${x} ${(30 + Math.sin(x / 1440 * Math.PI * 2 + 0.6) * 7 + Math.sin(x / 260) * 2.5).toFixed(1)} `;
      return d + 'Z';
    };
    // Hanging edge: a flat run with a few drops of different lengths, each with a rounded tip.
    const drips = (seed) => {
      const r = rand(seed), base = 12;
      let d = `M0 0 H1440 V${base} `, x = 1440;
      while (x > 60) {
        const gap = 90 + r() * 170, w = 18 + r() * 22, len = 14 + r() * 38, cx = x - gap;
        if (cx - w < 0) break;
        d += `L${cx + w} ${base} C${cx + w * 0.45} ${base} ${cx + w * 0.42} ${base + 4} ${cx + w * 0.36} ${base + len - w * 0.36} `
           + `A${w * 0.36} ${w * 0.36} 0 0 1 ${cx - w * 0.36} ${base + len - w * 0.36} `
           + `C${cx - w * 0.42} ${base + 4} ${cx - w * 0.45} ${base} ${cx - w} ${base} `;
        x = cx - w;
      }
      return d + `L0 ${base} Z`;
    };
    $('#dripTop').setAttribute('d', surface());
    $('#dripBottom').setAttribute('d', drips(48271));
  }

  // ---------- Sample kit, kept in this browser only ----------
  const KIT_KEY = 'lqdo-kit';
  const kit = new Set((() => { try { const v = JSON.parse(localStorage.getItem(KIT_KEY) || '[]'); return Array.isArray(v) ? v.filter(n => PRODUCTS.some(p => p.n.toLowerCase() === String(n).toLowerCase())).map(n => PRODUCTS.find(p => p.n.toLowerCase() === n.toLowerCase()).n) : []; } catch { return []; } })());
  const saveKit = () => { try { localStorage.setItem(KIT_KEY, JSON.stringify([...kit])); } catch { /* storage unavailable */ } };
  const kitShelf = $('#kitShelf'), kitList = $('#kitList');
  const renderKit = () => {
    const count = $('#kitCount');
    if (count) { count.textContent = kit.size || ''; count.setAttribute('aria-label', kit.size ? `${kit.size} in your kit` : ''); }
    if (!kitShelf) return;
    const items = [...kit].map(n => PRODUCTS.find(p => p.n === n));
    kitShelf.innerHTML = items.length ? items.map(p => packSVG(p, 150)).join('') : '<p class="ph">Nothing added yet. Leave it empty and we will send the three syrups.</p>';
    kitList.innerHTML = items.map(p => `<li><span><i style="--sw:${esc(p.c)}"></i>${esc(p.n)} <span class="muted">${esc(p.s)}</span></span><button type="button" data-n="${esc(p.n)}" aria-label="Remove ${esc(p.n)} from kit">Remove</button></li>`).join('');
    $('#submitBtn').textContent = items.length ? `Request ${items.length} sample${items.length > 1 ? 's' : ''}` : 'Request the three syrups';
  };
  const syncShelfButtons = () => $$('.add').forEach(b => {
    const on = kit.has(b.dataset.n);
    b.setAttribute('aria-pressed', String(on));
    b.textContent = on ? (b.dataset.on ?? 'In your kit') : (b.dataset.off ?? 'Add to kit');
  });
  const toggleKit = (n) => { kit.has(n) ? kit.delete(n) : kit.add(n); saveKit(); renderKit(); syncShelfButtons(); };
  kitList?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-n]'); if (!b) return;
    const i = $$('button[data-n]', kitList).indexOf(b);
    toggleKit(b.dataset.n);
    const rest = $$('button[data-n]', kitList);
    (rest[Math.min(i, rest.length - 1)] ?? $('#email')).focus();
  });

  // ---------- Range: one entry under each bottle in the photo ----------
  // Each shelf lists one product type; pouch shelves also draw the pack.
  for (const shelf of $$('[data-shelf]')) {
    const drawn = shelf.dataset.draw === 'true';
    shelf.innerHTML = PRODUCTS.filter(p => p.t === shelf.dataset.shelf).map(p => `<li class="item" style="--sw:${esc(p.c)}">${drawn ? packSVG(p, 240) : ''}<h3>${esc(p.n)}</h3><p class="claims">${esc(p.s)} · ${esc(p.claims)}</p><button class="add" type="button" data-n="${esc(p.n)}" aria-pressed="false">Add to kit</button></li>`).join('');
    shelf.addEventListener('click', (e) => { const b = e.target.closest('.add'); if (b) toggleKit(b.dataset.n); });
  }
  syncShelfButtons();
  renderKit();

  const PUMP_ML = 7.5; // one pump of syrup

  // ---------- Dosing: pumps per cup, cups drawn to scale ----------
  if ($('#sizes')) {
    const SIZES = [{ oz: 8, ml: 240, pumps: 2 }, { oz: 12, ml: 350, pumps: 3 }, { oz: 16, ml: 470, pumps: 4 }, { oz: 20, ml: 590, pumps: 5 }];
    $('#sizes').innerHTML = SIZES.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 1}">${s.oz} oz <span class="muted">(${s.ml} ml)</span></button>`).join('');
    $('#cups').innerHTML = SIZES.map((s, i) => {
      const h = Math.round(110 * Math.cbrt(s.ml / 240) ** 1.4), w = Math.round(68 * Math.cbrt(s.ml / 240)), top = 262 - h;
      const fillTop = top + h * .14, syrupH = Math.max(8, h * (s.pumps * PUMP_ML / s.ml) * 3);
      return `<svg class="cup" data-i="${i}" data-on="${i === 1}" width="${w + 8}" height="264" viewBox="0 0 ${w + 8} 264">
        <defs><clipPath id="cupc${i}"><path d="M4 ${top} L10 262 H${w - 2} L${w + 4} ${top} Z"/></clipPath></defs>
        <g clip-path="url(#cupc${i})"><g class="lvl"><rect x="0" y="${fillTop}" width="${w + 8}" height="${262 - fillTop}" fill="var(--field)"/><rect x="0" y="${262 - syrupH}" width="${w + 8}" height="${syrupH}" fill="var(--color)"/></g></g>
        <path d="M4 ${top} L10 262 H${w - 2} L${w + 4} ${top}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/></svg>`;
    }).join('');
    const setDose = (i) => {
      const s = SIZES[i];
      $$('#sizes button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
      $$('#cups .cup').forEach(c => { c.dataset.on = String(+c.dataset.i === i); });
      $('#doseOut').innerHTML = `${s.pumps} pumps<small>${s.pumps * PUMP_ML} ml of syrup for a ${s.oz} oz (${s.ml} ml) drink. A starting point; adjust to taste.</small>`;
    };
    $('#sizes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setDose(+b.dataset.i); });
    setDose(1);
  }

  // ---------- Recipes ----------
  if ($('#rxList')) {
    // Base amounts are for a 12 oz (350 ml) drink; other sizes scale every liquid by volume.
    // Syrup is counted in pumps (PUMP_ML each) and rounded to the nearest half pump.
    const RX_SIZES = [{ oz: 8, ml: 240 }, { oz: 12, ml: 350 }, { oz: 16, ml: 470 }];
    const RECIPES = [
      { id: 'rasp-soda', syrup: 'Raspberry syrup', name: 'Raspberry soda', kind: 'Cold · alcohol-free', glass: 'highball',
        what: 'Bright, tart and pink. The easiest way onto a menu.', layers: ['#c8143f', '#f4a6b8'], ice: true,
        ing: [['Raspberry syrup', 3, 'pump'], ['Fresh lime juice', 10, 'ml'], ['Soda water', 280, 'ml'], ['Ice', null, 'to the top']],
        method: ['Pump the syrup and lime into the glass.', 'Fill with ice, top with soda.', 'Stir once from the bottom so the color rises.'] },
      { id: 'rasp-matcha', syrup: 'Raspberry syrup', name: 'Raspberry matcha latte', kind: 'Cold · café', glass: 'highball',
        what: 'Three layers: raspberry, milk, then matcha poured slowly on top.', layers: ['#c8143f', '#f6eee6', '#7d9a3c'], ice: true,
        ing: [['Raspberry syrup', 2, 'pump'], ['Cold milk', 220, 'ml'], ['Matcha', 2, 'g'], ['Hot water (80 °C)', 60, 'ml']],
        method: ['Whisk the matcha with the water until smooth.', 'Pump the syrup into the glass and fill with ice.', 'Pour in the milk, then float the matcha over the back of a spoon.'] },
      { id: 'rasp-lemonade', syrup: 'Raspberry syrup', name: 'Raspberry lemonade', kind: 'Cold · batchable', glass: 'mason',
        what: 'A jug drink for counters. Make a litre, pour to order.', layers: ['#e0475f'], ice: true,
        ing: [['Raspberry syrup', 3, 'pump'], ['Fresh lemon juice', 30, 'ml'], ['Cold water', 260, 'ml'], ['Ice', null, 'to the top']],
        method: ['Stir syrup, lemon and water together.', 'Pour over ice.', 'For a litre: multiply by three and keep chilled for the day.'] },
      { id: 'rasp-smash', syrup: 'Raspberry syrup', name: 'Raspberry gin smash', kind: 'Cocktail', glass: 'rocks',
        what: 'Gin, raspberry and mint, shaken hard and served short.', layers: ['#b3123a'], ice: true, spirit: true,
        ing: [['Raspberry syrup', 2, 'pump'], ['Gin', 50, 'ml'], ['Fresh lemon juice', 20, 'ml'], ['Mint leaves', 6, 'leaves']],
        method: ['Press the mint gently in the shaker.', 'Add everything else with ice and shake for ten seconds.', 'Double strain over fresh ice.'] },

      { id: 'van-latte', syrup: 'Vanilla syrup', name: 'Vanilla latte', kind: 'Hot · café', glass: 'mug',
        what: 'The menu staple. Syrup goes in before the espresso so it mixes on its own.', layers: ['#b9773a', '#f3e6d4'], foam: true,
        ing: [['Vanilla syrup', 2, 'pump'], ['Espresso', 36, 'ml'], ['Steamed milk', 280, 'ml']],
        method: ['Pump the syrup into the cup.', 'Pull the espresso straight onto it.', 'Pour the milk, finishing with a thin layer of foam.'] },
      { id: 'van-cold-foam', syrup: 'Vanilla syrup', name: 'Vanilla cold foam cold brew', kind: 'Cold · café', glass: 'highball',
        what: 'Plain cold brew under a sweet vanilla foam that slowly drifts down.', layers: ['#3b2416', '#f3e3cc'], ice: true,
        ing: [['Vanilla syrup', 2, 'pump'], ['Cold brew', 240, 'ml'], ['Cream', 40, 'ml'], ['Milk', 20, 'ml']],
        method: ['Fill the glass with ice and cold brew.', 'Froth the syrup, cream and milk until thick but pourable.', 'Spoon the foam on top.'] },
      { id: 'van-cream-soda', syrup: 'Vanilla syrup', name: 'Vanilla cream soda', kind: 'Cold · alcohol-free', glass: 'highball',
        what: 'An old soda-fountain drink with a splash of cream on top.', layers: ['#f2c78a', '#fbf3e6'], ice: true,
        ing: [['Vanilla syrup', 3, 'pump'], ['Soda water', 280, 'ml'], ['Cream', 15, 'ml'], ['Ice', null, 'to the top']],
        method: ['Pump the syrup over ice.', 'Top with soda and stir.', 'Float the cream.'] },
      { id: 'van-old-fashioned', syrup: 'Vanilla syrup', name: 'Vanilla old fashioned', kind: 'Cocktail', glass: 'rocks',
        what: 'Vanilla in place of sugar. Rounder, and quicker to build behind a bar.', layers: ['#a65a06'], ice: true, spirit: true,
        ing: [['Vanilla syrup', 1, 'pump'], ['Bourbon or dark rum', 60, 'ml'], ['Angostura bitters', 2, 'dashes'], ['Orange peel', 1, 'strip']],
        method: ['Stir syrup, spirit and bitters with ice for twenty seconds.', 'Strain over one large cube.', 'Squeeze the orange peel over the top and drop it in.'] },

      { id: 'lime-cooler', syrup: 'Lime syrup', name: 'Lime cooler', kind: 'Cold · alcohol-free', glass: 'highball',
        what: 'Lime, mint and soda. Clean and sharp on a hot afternoon.', layers: ['#a7c903', '#dff0a8'], ice: true,
        ing: [['Lime syrup', 3, 'pump'], ['Mint leaves', 6, 'leaves'], ['Soda water', 280, 'ml'], ['Ice', null, 'to the top']],
        method: ['Clap the mint between your hands and drop it in.', 'Add syrup and ice, top with soda.', 'Lift once with a bar spoon.'] },
      { id: 'lime-iced-tea', syrup: 'Lime syrup', name: 'Lime iced tea', kind: 'Cold · batchable', glass: 'mason',
        what: 'Black tea with lime. Holds well in a dispenser through a service.', layers: ['#8a5a1c', '#b3a23c'], ice: true,
        ing: [['Lime syrup', 3, 'pump'], ['Chilled black tea', 280, 'ml'], ['Lime wheel', 1, 'slice'], ['Ice', null, 'to the top']],
        method: ['Brew the tea strong and let it cool.', 'Stir in the syrup.', 'Pour over ice with a lime wheel.'] },
      { id: 'lime-calamansi', syrup: 'Lime syrup', name: 'Calamansi lime spritz', kind: 'Cold · alcohol-free', glass: 'wine',
        what: 'Calamansi and lime with soda in a wine glass, so it looks the part.', layers: ['#c9da5a'], ice: true,
        ing: [['Lime syrup', 2, 'pump'], ['Calamansi juice', 20, 'ml'], ['Soda water', 200, 'ml'], ['Ice', null, 'half a glass']],
        method: ['Build syrup and calamansi over ice.', 'Top with soda.', 'Garnish with a halved calamansi.'] },
      { id: 'lime-mojito', syrup: 'Lime syrup', name: 'Lime mojito', kind: 'Cocktail', glass: 'highball',
        what: 'The syrup replaces sugar and half the lime, so it builds in one glass.', layers: ['#b8d63a', '#e8f3c4'], ice: true, spirit: true,
        ing: [['Lime syrup', 2, 'pump'], ['White rum', 50, 'ml'], ['Mint leaves', 8, 'leaves'], ['Soda water', 120, 'ml']],
        method: ['Press the mint with the syrup in the glass.', 'Add rum and crushed ice, stir.', 'Top with soda and more ice.'] },
    ];
    const GLASS = {
      highball: { path: 'M30 18 L34 140 H86 L90 18', top: 30 },
      mason: { path: 'M26 26 H94 V134 Q94 142 86 142 H34 Q26 142 26 134 Z', top: 36, rim: 'M24 18 H96 V28 H24 Z' },
      rocks: { path: 'M20 60 L26 140 H94 L100 60', top: 72 },
      mug: { path: 'M22 44 V128 Q22 142 36 142 H82 Q96 142 96 128 V44', top: 56, handle: 'M96 64 Q118 64 118 88 Q118 112 96 112' },
      wine: { path: 'M28 18 Q24 74 60 86 Q96 74 92 18', top: 36, stem: 'M60 86 V136 M40 140 H80' },
    };
    const rxGlass = (r) => {
      const g = GLASS[r.glass], id = `rx-${r.id}`, n = r.layers.length, bottom = r.glass === 'wine' ? 86 : 142, h = bottom - g.top;
      // layers are listed bottom first: syrup sits at the bottom of the glass
      const bands = r.layers.map((c, i) => `<rect x="0" y="${(g.top + h * (n - 1 - i) / n).toFixed(1)}" width="120" height="${(h / n + 1).toFixed(1)}" fill="${esc(c)}"/>`).join('');
      const ice = r.ice ? `<g fill="#fff" fill-opacity=".45" stroke="#fff" stroke-opacity=".8"><rect x="40" y="${g.top + 4}" width="20" height="18" rx="4" transform="rotate(-12 50 ${g.top + 13})"/><rect x="62" y="${g.top + 10}" width="18" height="17" rx="4" transform="rotate(10 71 ${g.top + 18})"/></g>` : '';
      const foam = r.foam ? `<rect x="0" y="${g.top - 2}" width="120" height="12" fill="#fbf5ec"/>` : '';
      return `<svg class="rx-glass" viewBox="0 0 124 150" aria-hidden="true">
        <defs><clipPath id="${id}"><path d="${g.path} Z"/></clipPath></defs>
        <g clip-path="url(#${id})"><g class="liq">${bands}${foam}${ice}</g></g>
        ${g.rim ? `<path d="${g.rim}" fill="var(--ink)"/>` : ''}
        <path d="${g.path}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
        ${g.handle ? `<path d="${g.handle}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>` : ''}
        ${g.stem ? `<path d="${g.stem}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linecap="round"/>` : ''}
      </svg>`;
    };
    const halves = (x) => Math.max(0.5, Math.round(x * 2) / 2);
    const fmtNum = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(1)).replace(/\.0$/, '');
    const rxAmount = ([, qty, unit], scale) => {
      if (qty == null) return unit;
      if (unit === 'pump') { const p = halves(qty * scale); return `${fmtNum(p)} pump${p === 1 ? '' : 's'} (${Math.round(p * PUMP_ML)} ml)`; }
      if (unit === 'ml') return `${Math.round(qty * scale / 5) * 5} ml`;
      if (unit === 'g') return `${fmtNum(Math.round(qty * scale * 2) / 2)} g`;
      return `${qty} ${unit}`; // counts (leaves, dashes, slices) stay as written
    };
    let rxFilter = 'all', rxSize = 1;
    // Cocktails are poured to a fixed measure; everything else scales with the cup.
    const rxScale = (r) => (r.spirit ? 1 : RX_SIZES[rxSize].ml / 350);
    const rxColor = (n) => PRODUCTS.find(p => p.n === n)?.c ?? 'var(--ink)';
    $('#rxFilter').innerHTML = [['all', 'All drinks'], ...PRODUCTS.filter(p => p.t === 'syrup').map(p => [p.n, p.n.replace(' syrup', '')])]
      .map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === 'all'}">${v === 'all' ? '' : `<i style="--sw:${esc(rxColor(v))}"></i>`}${esc(l)}</button>`).join('');
    $('#rxSize').innerHTML = RX_SIZES.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === rxSize}">${s.oz} oz</button>`).join('');
    const renderRecipes = () => {
      const size = RX_SIZES[rxSize];
      $('#rxList').innerHTML = RECIPES.map(r => `
        <li class="rx" data-syrup="${esc(r.syrup)}" style="--sw:${esc(rxColor(r.syrup))};--sw-ink:color-mix(in oklch,${esc(rxColor(r.syrup))} 80%,var(--ink))" ${rxFilter !== 'all' && rxFilter !== r.syrup ? 'hidden' : ''}>
          ${rxGlass(r)}
          <div>
            <h3>${esc(r.name)}</h3>
            <p class="what">${esc(r.what)}</p>
            <span class="tag">${esc(r.kind)} · ${esc(r.syrup)}</span>
          </div>
          <div class="rx-body2">
            <ul class="rx-ing" aria-label="Ingredients for ${r.spirit ? 'one' : `a ${size.oz} oz`} ${esc(r.name)}">${r.ing.map(i => `<li><span>${esc(i[0])}</span><b>${esc(rxAmount(i, rxScale(r)))}</b></li>`).join('')}</ul>
            <details><summary>Method</summary><ol>${r.method.map(m => `<li>${esc(m)}</li>`).join('')}</ol></details>
            ${r.spirit ? '<p class="muted" style="font-size:14px;margin-top:8px">One standard serve: cocktails keep the same measure at every cup size. Contains alcohol; serve only where licensed.</p>' : ''}
            <div class="rx-actions">
              <button class="add" type="button" data-n="${esc(r.syrup)}" data-off="Add ${esc(r.syrup.toLowerCase())} to kit" data-on="${esc(r.syrup)} is in your kit" aria-pressed="false"></button>
              <button class="rx-copy" type="button" data-id="${esc(r.id)}">Copy recipe</button>
            </div>
          </div>
        </li>`).join('');
      const shown = RECIPES.filter(r => rxFilter === 'all' || rxFilter === r.syrup).length;
      $('#rxCount').textContent = `${shown} drink${shown === 1 ? '' : 's'}, amounts for ${size.oz} oz (${size.ml} ml).`;
      syncShelfButtons();
    };
    $('#rxFilter').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      rxFilter = b.dataset.v;
      $$('#rxFilter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $$('#rxList .rx').forEach(li => { li.hidden = rxFilter !== 'all' && li.dataset.syrup !== rxFilter; });
      const shown = $$('#rxList .rx').filter(li => !li.hidden).length;
      $('#rxCount').textContent = `${shown} drink${shown === 1 ? '' : 's'}, amounts for ${RX_SIZES[rxSize].oz} oz (${RX_SIZES[rxSize].ml} ml).`;
      // Picking a syrup also sets the page flavor, so the 3D bottle above matches.
      // No full-screen wipe here: the reader is mid-page, so the colors just cross-fade.
      const f = FLAVORS.findIndex(x => rxFilter.startsWith(x.name));
      if (f >= 0) applyFlavor(FLAVORS[f]);
    });
    $('#rxSize').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      rxSize = +b.dataset.i;
      $$('#rxSize button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const open = new Set($$('#rxList details[open]').map(d => d.closest('.rx').dataset.syrup + d.closest('.rx').querySelector('h3').textContent));
      renderRecipes();
      $$('#rxList details').forEach(d => { if (open.has(d.closest('.rx').dataset.syrup + d.closest('.rx').querySelector('h3').textContent)) d.open = true; });
      $$('#rxList .liq').forEach(l => l.animate([{ transform: 'scaleY(.6)' }, { transform: 'scaleY(1)' }], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
    });
    $('#rxList').addEventListener('click', async (e) => {
      const add = e.target.closest('.add'); if (add) { toggleKit(add.dataset.n); return; }
      const copy = e.target.closest('.rx-copy'); if (!copy) return;
      const r = RECIPES.find(x => x.id === copy.dataset.id), size = RX_SIZES[rxSize], scale = rxScale(r);
      const text = `${r.name}${r.spirit ? '' : ` (${size.oz} oz)`}\n${r.ing.map(i => `- ${i[0]}: ${rxAmount(i, scale)}`).join('\n')}\n\n${r.method.map((m, i) => `${i + 1}. ${m}`).join('\n')}\n\nLQDO ${r.syrup.toLowerCase()}`;
      try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
      catch { copy.textContent = 'Copy failed'; }
      setTimeout(() => { copy.textContent = 'Copy recipe'; }, 1800);
    });
    renderRecipes();
  }

  // ---------- Trade: order planner ----------
  // Case = 12 packs. Syrup drink counts use the dosing guide's 12 oz serve (3 pumps, 22.5 ml).
  if ($('#calcForm')) {
    const CASE = 12, SERVE_ML = 3 * PUMP_ML;
    const sel = $('#calcProduct'), cases = $('#calcCases'), out = $('#calcOut');
    sel.innerHTML = PRODUCTS.map(p => `<option value="${esc(p.n)}">${esc(p.n)} (${esc(p.s)})</option>`).join('');
    const clampCases = () => { const n = Math.round(Number(cases.value)); return Number.isFinite(n) ? Math.min(200, Math.max(1, n)) : 1; };
    const fmt = new Intl.NumberFormat('en-PH');
    const renderCalc = () => {
      const p = PRODUCTS.find(x => x.n === sel.value), n = clampCases(), packs = n * CASE;
      const rows = [[fmt.format(packs), `${p.t === 'syrup' ? 'bottles' : 'pouches'} in ${n} case${n > 1 ? 's' : ''}`]];
      if (p.t === 'syrup') {
        rows.push([`${fmt.format(packs)} L`, 'of syrup']);
        rows.push([`≈ ${fmt.format(Math.floor(packs * 1000 / SERVE_ML))}`, '12 oz drinks at 3 pumps each']);
      } else {
        rows.push([`${fmt.format(packs)} kg`, 'of drink powder']);
      }
      out.innerHTML = rows.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    };
    sel.addEventListener('change', renderCalc);
    cases.addEventListener('input', renderCalc);
    cases.addEventListener('blur', () => { cases.value = clampCases(); renderCalc(); });
    $('#calcForm').addEventListener('click', (e) => {
      const b = e.target.closest('[data-step]'); if (!b) return;
      cases.value = Math.min(200, Math.max(1, clampCases() + Number(b.dataset.step)));
      renderCalc();
    });
    renderCalc();
  }

  // ---------- Request form: validates, then posts to /api/kit ----------
  if ($('form.request')) {
    const form = $('form.request'), email = $('#email'), consent = $('#consent');
    const setErr = (input, el, msg) => { el.textContent = msg; input.setAttribute('aria-invalid', String(!!msg)); return !msg; };
    const vEmail = () => setErr(email, $('#email-err'), !email.value.trim() ? 'Enter your work email so we know where to send pricing.' : !email.checkValidity() ? 'That email looks incomplete. Check for a missing @ or domain.' : '');
    const vConsent = () => setErr(consent, $('#consent-err'), consent.checked ? '' : 'Tick the box so we are allowed to email you.');
    email.addEventListener('blur', () => email.value && vEmail());
    consent.addEventListener('change', vConsent);
    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      const okE = vEmail(), okC = vConsent();
      if (!okE) { email.focus(); return; }
      if (!okC) { consent.focus(); return; }
      const status = $('#formStatus'), btn = $('#submitBtn');
      const what = kit.size ? `${kit.size} sample${kit.size > 1 ? 's' : ''}` : 'the three syrups';
      sending = true; btn.setAttribute('aria-busy', 'true'); btn.disabled = true;
      status.textContent = 'Sending your request...';
      try {
        const res = await fetch('/api/kit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email: email.value.trim(), consent: true, items: [...kit], company: $('#company').value }),
          signal: AbortSignal.timeout(15000),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          status.textContent = `Thanks. Your request for ${what} is in. We will reply to ${email.value.trim()} with trade pricing.`;
          form.reset(); kit.clear(); saveKit(); renderKit();
        } else if (res.status === 429) {
          status.textContent = 'Too many requests from this connection. Please try again in a few minutes.';
        } else {
          status.textContent = data?.error?.message ?? 'We could not send your request. Please try again.';
        }
      } catch {
        status.textContent = 'We could not reach the server. Check your connection and try again.';
      } finally {
        sending = false; btn.removeAttribute('aria-busy'); btn.disabled = false;
      }
    });
  }
}
