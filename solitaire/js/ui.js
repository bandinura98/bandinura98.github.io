/* ═══════════════════════════════════════════════════════════
   Arcana Solitaire · rendering and input
   ═══════════════════════════════════════════════════════════ */
(() => {
  'use strict';
  const E = window.SolEngine, G = window.SolGames;
  const $ = (s) => document.querySelector(s);
  const SUIT = ['♠︎', '♥︎', '♦︎', '♣︎'];
  const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const GLYPH = { 11: '☿︎', 12: '☽︎', 13: '☉︎' };      // esoteric courts: Mercury, Moon, Sun
  const PIPS = {
    2: [[50, 0], [50, 100, 1]], 3: [[50, 0], [50, 50], [50, 100, 1]],
    4: [[25, 0], [75, 0], [25, 100, 1], [75, 100, 1]],
    5: [[25, 0], [75, 0], [50, 50], [25, 100, 1], [75, 100, 1]],
    6: [[25, 0], [75, 0], [25, 50], [75, 50], [25, 100, 1], [75, 100, 1]],
    7: [[25, 0], [75, 0], [50, 25], [25, 50], [75, 50], [25, 100, 1], [75, 100, 1]],
    8: [[25, 0], [75, 0], [50, 25], [25, 50], [75, 50], [50, 75, 1], [25, 100, 1], [75, 100, 1]],
    9: [[25, 0], [75, 0], [25, 33], [75, 33], [50, 50], [25, 67, 1], [75, 67, 1], [25, 100, 1], [75, 100, 1]],
    10: [[25, 0], [75, 0], [50, 17], [25, 33], [75, 33], [25, 67, 1], [75, 67, 1], [50, 83, 1], [25, 100, 1], [75, 100, 1]]
  };

  /* ── i18n ── */
  const T = {
    en: { new: 'New', restart: 'Restart', undo: 'Undo', hint: 'Hint', redeal: 'Redeal', rules: 'Rules', choose: 'Choose a game', search: 'Search',
      won: 'You won!', other: 'Another game', noMoves: 'No moves left. Try Undo or a new deal.', fillEmpty: 'Fill every empty pile before dealing.',
      winLine: (t, m) => `${t} · ${m} moves`, played: (p, w, b) => `Played ${p} · Won ${w}` + (b ? ` · Best ${b}` : ''), games: 'games' },
    tr: { new: 'Yeni', restart: 'Baştan', undo: 'Geri al', hint: 'İpucu', redeal: 'Yeniden dağıt', rules: 'Kurallar', choose: 'Oyun seç', search: 'Ara',
      won: 'Kazandın!', other: 'Başka oyun', noMoves: 'Hamle kalmadı. Geri al ya da yeni dağıt.', fillEmpty: 'Dağıtmadan önce boş sütunları doldur.',
      winLine: (t, m) => `${t} · ${m} hamle`, played: (p, w, b) => `Oynanan ${p} · Kazanılan ${w}` + (b ? ` · En iyi ${b}` : ''), games: 'oyun' }
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }
  };
  const qs = new URLSearchParams(location.search);
  let lang = qs.get('lang') || (() => { try { return localStorage.getItem('lang'); } catch { return null; } })() ||
    ((navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en');
  if (!T[lang]) lang = 'en';
  const t = (k) => T[lang][k];

  /* ── rules text, generated from the configuration ── */
  function rulesOf(def) {
    const tr = lang === 'tr', out = [];
    const F = def.found || {}, Tb = def.tab, S = def.stock;
    const rel = (r) => ({
      alt: tr ? 'renkleri değişerek' : 'in alternating colours', suit: tr ? 'aynı takımdan' : 'in suit',
      color: tr ? 'aynı renkten' : 'in the same colour', 'diff-suit': tr ? 'kendi takımı dışında herhangi bir takımdan' : 'in any suit but its own',
      any: tr ? 'takımına bakmadan' : 'regardless of suit' }[r]);
    if (def.win === 'tab-empty') out.push(tr ? 'Amaç: masadaki bütün kartları açık kartın üstüne atmak. Atılan kart açık karttan bir büyük ya da bir küçük olmalı.' : 'Goal: clear the tableau by playing cards one higher or one lower than the waste card.');
    else if (def.id === 'tripeaks') out.push(tr ? 'Amaç: üç tepeyi temizlemek. Açık karttan bir büyük ya da küçük kartı at; As ile Papaz birbirine bağlanır.' : 'Goal: clear the three peaks by playing cards one higher or lower than the waste card; Ace and King connect.');
    else if (def.pairs13) out.push(tr ? 'Amaç: piramidi bitirmek. Toplamı 13 eden iki açık kartı birbirinin üstüne sürükle (J=11, Q=12). Papaz tek başına gider.' : 'Goal: clear the pyramid by pairing two free cards that add up to 13 (J=11, Q=12). Kings go alone.');
    else if (def.win === 'acesup') out.push(tr ? 'Amaç: masada sadece dört As kalsın. Başka bir sütunun üstünde aynı takımdan daha büyük kart varsa bir kartı atabilirsin.' : 'Goal: end with only the four Aces. Discard a card when a higher card of the same suit sits on top of another pile.');
    else if (F.spider) out.push(tr ? 'Amaç: Papaz’dan As’a aynı takımdan tam diziler kurmak; tamamlanan dizi masadan kalkar.' : 'Goal: build full King-to-Ace runs of one suit; completed runs leave the table.');
    else out.push(tr ? `Amaç: bütün kartları ${F.base === 'deal' ? 'temele, ilk açılan kartın değerinden başlayarak' : 'As’tan Papaz’a temele'} takım takım dizmek${F.wrap ? ' (Papaz’dan sonra As gelir)' : ''}.` :
      `Goal: move every card to the foundations by suit, ${F.base === 'deal' ? 'starting from the rank of the first card dealt there' : 'Ace to King'}${F.wrap ? ' (King wraps to Ace)' : ''}.`);
    if (def.acesOut) out.push(tr ? 'Aslar baştan temele konur.' : 'The Aces start on the foundations.');
    if (Tb && Tb.build && Tb.build.rel !== 'none' && !Tb.noBuild) {
      const dir = Tb.build.dir === 0 ? (tr ? 'birer büyük ya da küçük' : 'up or down') : (tr ? 'birer azalarak' : 'down');
      out.push(tr ? `Masada kartlar ${rel(Tb.build.rel)} ${dir} dizilir${Tb.build.wrap ? '; Papaz As’ın üstüne gelebilir' : ''}.` :
        `Tableau builds ${dir} ${rel(Tb.build.rel)}${Tb.build.wrap ? ', wrapping King onto Ace' : ''}.`);
      if (Tb.max) out.push(tr ? `Bir sütunda en fazla ${Tb.max} kart olabilir.` : `A pile can hold at most ${Tb.max} cards.`);
      const seq = Tb.seq || Tb.build.rel;
      if (seq === 'none') out.push(tr ? 'Kartlar tek tek taşınır.' : 'Cards move one at a time.');
      else if (seq === 'any-up') out.push(tr ? 'Açık kartlardan oluşan herhangi bir grup, sıralı olmasa bile birlikte taşınabilir.' : 'Any group of face-up cards can be moved together, in order or not.');
      else if (Tb.super) out.push(tr ? 'Diziler, boş hücre ve boş sütun sayısının izin verdiği kadar birlikte taşınır.' : 'Runs move together as far as free cells and empty piles allow.');
      else if (seq !== Tb.build.rel) out.push(tr ? `Birlikte sadece ${rel(seq)} sıralı diziler taşınabilir.` : `Only runs ${rel(seq)} move together.`);
      else out.push(tr ? 'Sıralı diziler birlikte taşınabilir.' : 'Ordered runs can be moved together.');
    }
    if (Tb) out.push({ any: tr ? 'Boş sütuna herhangi bir kart konabilir.' : 'Any card may fill an empty pile.',
      K: tr ? 'Boş sütuna sadece Papaz (ya da Papaz’la başlayan dizi) konabilir.' : 'Only a King (or a run starting with one) may fill an empty pile.',
      none: tr ? 'Boşalan sütun doldurulamaz.' : 'Empty piles stay empty.' }[Tb.empty || 'any']);
    if (Tb && Tb.autoFill) out.push(tr ? 'Rezervin (soldaki 13 kart) üst kartı oynanabilir; boşalan sütunlar rezervden kendiliğinden dolar.' : 'The top card of the 13-card reserve is playable; empty piles refill from it automatically.');
    if (def.reserve && def.reserve.open) out.push(tr ? 'Üstteki 16 kartlık rezervin her kartı her an oynanabilir.' : 'Every card of the 16-card reserve is available at any time.');
    const cells = def.layout.cells ? def.layout.cells.length : 0;
    if (cells) out.push(tr ? `${cells} boş hücrenin her biri bir kart tutar.` : `${cells} free cells hold one card each.`);
    if (def.kingsBottom) out.push(tr ? 'Dağıtımda Papazlar sütunların en altına konur.' : 'Kings are moved to the bottom of their piles when dealt.');
    if (S && S.to === 'waste') {
      const r = S.redeals === Infinity ? (tr ? 'sınırsız tekrar' : 'unlimited redeals') : S.redeals ? (tr ? `${S.redeals} kez tekrar` : `${S.redeals} redeal${S.redeals > 1 ? 's' : ''}`) : (tr ? 'tekrar yok' : 'no redeal');
      out.push(tr ? `Desteye tıklayınca ${S.draw || 1} kart açılır; ${r}.` : `Click the stock to turn ${S.draw || 1} card${(S.draw || 1) > 1 ? 's' : ''}; ${r}.`);
    }
    if (S && S.to === 'tab') out.push(tr ? `Desteye tıklayınca ${S.targets ? 'ilk ' + S.targets + ' sütuna' : 'her sütuna'} birer kart dağıtılır${S.noEmpty ? ' (boş sütun yokken)' : ''}.` :
      `Clicking the stock deals one card onto ${S.targets ? 'the first ' + S.targets + ' piles' : 'every pile'}${S.noEmpty ? ' (only when no pile is empty)' : ''}.`);
    if (def.redeal) out.push(tr ? `${def.redeal.times === Infinity ? 'İstediğin kadar' : def.redeal.times + ' kez'} “Yeniden dağıt” ile masadaki kartlar ${def.redeal.shuffle ? 'karıştırılıp' : 'sırası bozulmadan'} ${def.redeal.per}’er ${def.redeal.per}’er yeniden dağıtılır.` :
      `Redeal ${def.redeal.times === Infinity ? 'as often as you like' : def.redeal.times + ' times'}: the tableau is gathered${def.redeal.shuffle ? ', shuffled' : ' in order'} and dealt again in ${def.redeal.per}s.`);
    out.push(tr ? 'Kısayollar: tıkla = en iyi yere gönder · sürükle-bırak · Z geri al · H ipucu · N yeni oyun.' : 'Shortcuts: click = send to the best spot · drag and drop · Z undo · H hint · N new game.');
    return out;
  }

  /* ── state ── */
  const board = $('#board');
  let st = null, els = {}, where = {}, slots = [], geo = null, timer = 0, t0 = 0, elapsed = 0, sel = null, busy = false;
  const settings = store.get('sol-settings', { theme: qs.get('theme') || 'standard', game: 'klondike' });
  if (qs.get('theme')) settings.theme = qs.get('theme');
  const stats = store.get('sol-stats', {});

  function setTheme(th) {
    if (!['standard', 'esoteric', 'dark'].includes(th)) th = 'standard';
    document.body.dataset.theme = th; settings.theme = th; store.set('sol-settings', settings);
    document.querySelectorAll('.themes button').forEach((b) => b.classList.toggle('on', b.dataset.theme === th));
  }
  function setLang(l) {
    lang = T[l] ? l : 'en'; document.documentElement.lang = lang;
    try { localStorage.setItem('lang', lang); } catch { /* ignore */ }
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tp]').forEach((el) => { el.placeholder = t(el.dataset.tp); });
    document.querySelectorAll('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    if (st) $('#gameName').textContent = st.def.name[lang];
    buildMenu();
  }

  /* ── cards ── */
  function cardEl(c) {
    const el = document.createElement('div');
    el.className = 'card' + (E.isRed(c) ? ' red' : '');
    el.dataset.id = c.id;
    const s = SUIT[c.suit], r = RANK[c.rank];
    let mid = '';
    if (c.rank === 1) mid = `<div class="ace">${s}</div>`;
    else if (c.rank > 10) mid = `<div class="court"><b>${r}</b><span class="g">${GLYPH[c.rank]}</span><i>${s}</i></div>`;
    else mid = PIPS[c.rank].map(([x, y, rot]) => `<span class="pip${rot ? ' r' : ''}" style="left:${22 + x * 0.56}%;top:${19 + y * 0.62}%">${s}</span>`).join('');
    el.innerHTML = `<div class="face"><span class="ix tl"><b>${r}</b><i>${s}</i></span><span class="ix br"><b>${r}</b><i>${s}</i></span>${mid}<span class="mid">${s}</span></div><div class="back"></div>`;
    return el;
  }

  /* ── layout ── */
  function measure() {
    const def = st.def, L = def.layout;
    const W = board.clientWidth, H = board.clientHeight, pad = Math.max(8, Math.min(16, W * 0.015)), g = 0.16;
    const cols = L.cols;
    let maxY = 0, fanned = false;
    for (const p of st.piles) { maxY = Math.max(maxY, p.y); if (p.kind === 'tab' && p.fan === 'down') fanned = true; }
    const rows = maxY + 1 + (fanned ? 2.4 : 0.1);
    const cwW = (W - 2 * pad) / (cols * (1 + g) - g);
    const cwH = (H - 2 * pad) / (rows * 1.4 + (rows - 1) * g);
    const cw = Math.max(26, Math.min(cwW, cwH, 124));
    const ch = cw * 1.4, ux = cw * (1 + g), uy = ch + cw * g;
    const ox = Math.max(pad, (W - (cols * ux - g * cw)) / 2);
    board.style.setProperty('--cw', cw + 'px');
    board.style.setProperty('--ch', ch + 'px');
    board.classList.toggle('small', cw < 50);
    return { cw, ch, ux, uy, ox, pad, H };
  }
  const pileXY = (p) => [geo.ox + p.x * geo.ux, geo.pad + p.y * geo.uy];

  function positions(p) {
    const [x, y] = pileXY(p), n = p.cards.length, out = [];
    const { cw, ch } = geo;
    if (p.fan === 'down') {
      let dn = 0, up = 0;
      p.cards.forEach((c, k) => { if (k < n - 1) { if (c.up) up++; else dn++; } });
      const sd = ch * 0.1, su = ch * 0.27;
      const need = dn * sd + up * su;
      const avail = Math.max(ch * 0.5, geo.H - y - ch - geo.pad);
      const f = need > avail ? Math.max(0.28, avail / need) : 1;
      let yy = y;
      p.cards.forEach((c) => { out.push([x, yy]); yy += (c.up ? su : sd) * f; });
    } else if (p.fan === 'right') {
      const room = p.kind === 'reserve' ? (st.def.layout.reserveW || 6) * geo.ux - cw : cw * 0.6;
      const step = n > 1 ? Math.min(cw * (p.kind === 'reserve' ? 0.42 : 0.3), room / (n - 1)) : 0;
      p.cards.forEach((c, k) => out.push([x + k * step, y]));
    } else if (p.fan === 'right3') {
      const first = Math.max(0, n - 3);
      p.cards.forEach((c, k) => out.push([x + Math.max(0, k - first) * cw * 0.3, y]));
    } else {
      p.cards.forEach((c, k) => out.push([x + (p.kind === 'stock' ? -Math.min(k, 12) * 0.25 : 0), y - (p.kind === 'stock' || p.kind === 'found' ? Math.min(k, 12) * 0.25 : 0)]));
    }
    return out;
  }

  function render(opts = {}) {
    geo = measure();
    where = {};
    slots.forEach((s) => s.remove());
    slots = [];
    for (const p of st.piles) {
      if (p.kind === 'slot') continue;
      const s = document.createElement('div');
      s.className = 'slot ' + p.kind;
      s.dataset.pile = p.i;
      if (p.kind === 'found' && !p.conf.spider && !p.conf.discard) s.textContent = st.base === 1 ? 'A' : RANK[st.base];
      if (p.kind === 'stock') s.textContent = st.def.stock.to === 'waste' && st.redealsLeft > 0 ? '↻' : '';
      const [x, y] = pileXY(p);
      s.style.transform = `translate(${x}px,${y}px)`;
      board.appendChild(s);
      slots.push(s);
    }
    st.piles.forEach((p) => {
      const pos = positions(p);
      p.cards.forEach((c, k) => {
        let el = els[c.id];
        if (!el) { el = els[c.id] = cardEl(c); board.appendChild(el); }
        where[c.id] = [p.i, k];
        const wasDown = el.classList.contains('down');
        el.classList.toggle('down', !c.up);
        if (wasDown && c.up && !opts.noFlip) { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
        el.classList.toggle('lock', p.kind === 'slot' && c.up && E.blocked(st, p));
        el.classList.remove('hint');
        el.style.zIndex = String((p.kind === 'slot' ? p.row * 10 + 1 : 100 + p.i * 2) * 1 + k + (p.kind === 'slot' ? 0 : 0));
        if (p.kind === 'slot') el.style.zIndex = String(10 + p.row * 40 + Math.round(p.x * 2));
        el.style.transform = `translate(${pos[k][0]}px,${pos[k][1]}px)`;
      });
    });
    const bottom = Math.max(...st.piles.map((p) => { const ps = positions(p); const l = ps[ps.length - 1] || pileXY(p); return l[1] + geo.ch; }));
    board.style.setProperty('--h', bottom + 'px');
    $('#bRedeal').hidden = !st.def.redeal;
    $('#bRedeal').disabled = !(st.fanRedeals > 0);
    $('#bRedeal').textContent = t('redeal') + (st.def.redeal && st.fanRedeals !== Infinity ? ` (${st.fanRedeals})` : '');
    $('#sMoves').textContent = st.moves + (lang === 'tr' ? ' hamle' : ' moves');
  }

  /* ── game flow ── */
  function fmt(ms) { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function tick() { $('#sTime').textContent = fmt(elapsed + (t0 ? Date.now() - t0 : 0)); }
  function startClock() { if (!t0 && !st.won) { t0 = Date.now(); clearInterval(timer); timer = setInterval(tick, 500); } }
  function stopClock() { if (t0) { elapsed += Date.now() - t0; t0 = 0; } clearInterval(timer); tick(); }

  function start(id, seed) {
    const def = G.byId[id] || G.byId.klondike;
    board.querySelectorAll('.card').forEach((e) => e.remove());
    els = {}; sel = null; busy = false;
    st = E.newGame(def, seed);
    settings.game = def.id; store.set('sol-settings', settings);
    const s = stats[def.id] || (stats[def.id] = { p: 0, w: 0, b: 0 });
    s.p++; store.set('sol-stats', stats);
    stopClock(); elapsed = 0; t0 = 0; tick();
    $('#gameName').textContent = def.name[lang];
    $('#sDeal').textContent = '#' + st.seed;
    history.replaceState(null, '', '#' + def.id + '/' + st.seed);
    // deal animation: cards fly out of the stock corner
    render({ noFlip: true });
    const cards = [...board.querySelectorAll('.card')];
    const keep = cards.map((el) => el.style.transform);
    cards.forEach((el) => { el.style.transition = 'none'; el.style.transform = `translate(${geo.ox}px,${geo.pad}px)`; });
    void board.offsetWidth;
    cards.forEach((el, k) => { el.style.transition = ''; el.style.transitionDelay = Math.min(k * 9, 600) + 'ms'; el.style.transform = keep[k]; });
    const mine = st;
    setTimeout(() => { cards.forEach((el) => { el.style.transitionDelay = ''; }); if (st === mine) settle(); }, 1100);
    $('#win').hidden = true;
  }

  function settle() {
    render();
    if (st.won) return celebrate();
    const a = E.autoMove(st);
    if (a) { busy = true; setTimeout(() => { E.move(st, a.from, a.ci, a.to); settle(); }, 120); return; }
    if (E.canFinish(st)) {
      busy = true;
      const step = () => { const m = E.finishStep(st); if (!m) { busy = false; return settle(); } E.move(st, m.from, m.ci, m.to); render(); setTimeout(step, 70); };
      return setTimeout(step, 150);
    }
    busy = false;
  }

  function doMove(from, ci, to) {
    if (!E.move(st, from, ci, to)) return false;
    startClock();
    sel = null;
    settle();
    return true;
  }

  function celebrate() {
    stopClock();
    const s = stats[st.def.id];
    s.w++; const tm = elapsed;
    if (!s.b || tm < s.b) s.b = tm;
    store.set('sol-stats', stats);
    const cards = [...board.querySelectorAll('.card')];
    const W = board.clientWidth, H = board.clientHeight;
    cards.forEach((el, k) => {
      el.style.transition = `transform 1.6s cubic-bezier(.15,.7,.25,1) ${k * 14}ms`;
      el.style.transform = `translate(${Math.random() * W - geo.cw / 2}px,${H * (0.2 + Math.random() * 0.8)}px) rotate(${Math.random() * 720 - 360}deg)`;
    });
    confetti();
    setTimeout(() => {
      $('#winLine').textContent = T[lang].winLine(fmt(tm), st.moves);
      $('#win').hidden = false;
    }, 900);
  }

  function confetti() {
    const cv = $('#confetti'), ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight;
    const css = getComputedStyle(document.body);
    const cols = [css.getPropertyValue('--accent'), css.getPropertyValue('--red'), css.getPropertyValue('--hint'), '#ffffff'].map((c) => c.trim() || '#fff');
    const ps = Array.from({ length: 180 }, () => ({ x: innerWidth / 2, y: innerHeight * 0.4, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 16 - 4,
      s: Math.random() * 7 + 3, r: Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
    let f = 0;
    (function loop() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= 0.99; p.r += 0.12;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (++f < 200) requestAnimationFrame(loop); else ctx.clearRect(0, 0, cv.width, cv.height);
    })();
  }

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200);
  }

  function hint() {
    if (busy || st.won) return;
    const h = E.hint(st);
    if (!h) return toast(t('noMoves'));
    if (h.stock != null) { const s = slots.find((x) => +x.dataset.pile === h.stock); const top = E.top(st.piles[h.stock]); (top ? els[top.id] : s).classList.add('hint'); }
    else if (h.redeal) $('#bRedeal').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 500, iterations: 2 });
    else {
      E.moving(st, h.from, h.ci).forEach((c) => els[c.id].classList.add('hint'));
      const d = st.piles[h.to], dt = E.top(d);
      if (dt) els[dt.id].classList.add('hint'); else { const s = slots.find((x) => +x.dataset.pile === h.to); if (s) s.classList.add('hint'); }
    }
    setTimeout(() => { board.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint')); }, 1400);
  }

  /* ── input ── */
  let drag = null;
  function pileAt(px, py, cards, from) {
    // the pile whose area overlaps the dragged card the most, among those that accept it
    const r = { x: px, y: py, w: geo.cw, h: geo.ch };
    let best = -1, bestA = 0;
    for (const p of st.piles) {
      if (!E.accepts(st, cards, from, p.i)) continue;
      const pos = positions(p);
      const [x, y] = pos.length ? pos[pos.length - 1] : pileXY(p);
      const [x0, y0] = pileXY(p);
      const rx = Math.min(x0, x), ry = Math.min(y0, y), rw = Math.max(x0, x) + geo.cw - rx, rh = Math.max(y0, y) + geo.ch - ry;
      const ax = Math.max(0, Math.min(r.x + r.w, rx + rw) - Math.max(r.x, rx));
      const ay = Math.max(0, Math.min(r.y + r.h, ry + rh) - Math.max(r.y, ry));
      if (ax * ay > bestA) { bestA = ax * ay; best = p.i; }
    }
    return bestA > geo.cw * geo.ch * 0.08 ? best : -1;
  }
  const local = (e) => { const b = board.getBoundingClientRect(); return [e.clientX - b.left + board.scrollLeft, e.clientY - b.top + board.scrollTop]; };

  board.addEventListener('pointerdown', (e) => {
    if (busy || !st || st.won || e.button > 0) return;
    const cel = e.target.closest('.card'), sl = e.target.closest('.slot');
    if (!cel) {
      if (sl && st.piles[+sl.dataset.pile].kind === 'stock') { if (E.stockClick(st)) { startClock(); settle(); } else if (st.msg) { toast(t(st.msg)); st.msg = null; } }
      return;
    }
    const [pi, ci] = where[cel.dataset.id];
    const p = st.piles[pi];
    if (p.kind === 'stock') { if (E.stockClick(st)) { startClock(); settle(); } else if (st.msg) { toast(t(st.msg)); st.msg = null; } return; }
    if (!E.canPick(st, pi, ci)) { cel.classList.remove('nope'); void cel.offsetWidth; cel.classList.add('nope'); return; }
    const cards = E.moving(st, pi, ci);
    const [mx, my] = local(e);
    const base = positions(p);
    drag = { from: pi, ci, cards, sx: mx, sy: my, moved: false, start: cards.map((c) => base[p.cards.indexOf(c)]), el: cel };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [mx, my] = local(e), dx = mx - drag.sx, dy = my - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.cards.forEach((c, k) => {
      const el = els[c.id]; el.classList.add('drag'); el.style.zIndex = String(5000 + k);
      el.style.transform = `translate(${drag.start[k][0] + dx}px,${drag.start[k][1] + dy}px) rotate(${Math.max(-6, Math.min(6, dx / 40))}deg)`;
    });
    drag.dx = dx; drag.dy = dy;
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag; drag = null;
    d.cards.forEach((c) => els[c.id].classList.remove('drag'));
    if (d.moved) {
      const to = pileAt(d.start[0][0] + d.dx, d.start[0][1] + d.dy, d.cards, d.from);
      if (to < 0 || !doMove(d.from, d.ci, to)) render();
      return;
    }
    // a click
    const def = st.def;
    if (def.pairs13) {
      const c = st.piles[d.from].cards[d.ci];
      const disc = st.piles.find((p) => p.kind === 'found');
      if (c.rank === 13) { doMove(d.from, d.ci, disc.i); return; }
      if (sel && sel.pile !== d.from) {
        if (doMove(sel.pile, sel.ci, d.from)) return;
      }
      board.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
      sel = { pile: d.from, ci: d.ci }; els[c.id].classList.add('sel');
      return;
    }
    const to = E.smartTarget(st, d.from, d.ci);
    if (to < 0 || !doMove(d.from, d.ci, to)) { d.el.classList.remove('nope'); void d.el.offsetWidth; d.el.classList.add('nope'); }
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', () => { if (drag) { drag = null; render(); } });

  /* ── controls ── */
  $('#bNew').onclick = () => start(st.def.id);
  $('#bRestart').onclick = () => { const s = stats[st.def.id]; if (s) s.p--; start(st.def.id, st.seed); };
  $('#bUndo').onclick = () => { if (!busy && E.undo(st)) render(); };
  $('#bHint').onclick = hint;
  $('#bRedeal').onclick = () => { if (!busy && E.redeal(st)) { startClock(); settle(); } };
  $('#gameBtn').onclick = () => { $('#menu').hidden = false; buildMenu(); $('#search').focus(); };
  $('#bRules').onclick = () => {
    $('#rulesH').textContent = st.def.name[lang];
    $('#rulesList').innerHTML = rulesOf(st.def).map((x) => `<li>${x}</li>`).join('');
    const s = stats[st.def.id] || { p: 0, w: 0, b: 0 };
    $('#rulesStats').textContent = T[lang].played(s.p, s.w, s.b ? fmt(s.b) : '');
    $('#rules').hidden = false;
  };
  $('#wNew').onclick = () => start(st.def.id);
  $('#wMenu').onclick = () => { $('#win').hidden = true; $('#gameBtn').click(); };
  document.querySelectorAll('[data-close]').forEach((b) => b.onclick = () => b.closest('.sheet').hidden = true);
  document.querySelectorAll('.sheet').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s) s.hidden = true; }));
  document.querySelectorAll('.themes button').forEach((b) => b.onclick = () => setTheme(b.dataset.theme));
  document.querySelectorAll('.langs button').forEach((b) => b.onclick = () => setLang(b.dataset.lang));
  $('#search').oninput = buildMenu;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = [...document.querySelectorAll('.sheet')].filter((s) => !s.hidden);
      if (open.length) open.forEach((s) => s.hidden = true);
      else if (parent !== window) parent.postMessage('side-close', location.origin);
      return;
    }
    if (e.target.tagName === 'INPUT' || e.ctrlKey && e.key !== 'z' || e.metaKey || e.altKey) return;
    if ((e.key === 'z' || e.key === 'Z') || (e.ctrlKey && e.key === 'z')) $('#bUndo').click();
    if (e.key === 'h' || e.key === 'H') hint();
    if (e.key === 'n' || e.key === 'N') start(st.def.id);
  });
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => render({ noFlip: true }), 80); });

  function buildMenu() {
    const q = ($('#search').value || '').toLowerCase().trim();
    const by = {};
    G.list.forEach((g) => {
      if (q && !(g.name.en + ' ' + g.name.tr).toLowerCase().includes(q)) return;
      (by[g.cat] || (by[g.cat] = [])).push(g);
    });
    $('#menuList').innerHTML = Object.keys(G.cats).filter((c) => by[c]).map((c) => `<h3>${G.cats[c][lang]}</h3><div class="menu__grid">` +
      by[c].map((g) => { const s = stats[g.id]; return `<button data-g="${g.id}" class="${st && st.def.id === g.id ? 'on' : ''}">${g.name[lang]}<small>${(g.decks || 1) > 1 ? (lang === 'tr' ? '2 deste' : '2 decks') : (lang === 'tr' ? '1 deste' : '1 deck')}${s && s.w ? ' · ★ ' + s.w : ''}</small></button>`; }).join('') + '</div>').join('');
    $('#menuList').querySelectorAll('button').forEach((b) => b.onclick = () => { $('#menu').hidden = true; start(b.dataset.g); });
  }

  /* ── boot ── */
  setTheme(settings.theme);
  setLang(lang);
  const hash = location.hash.slice(1).split('/');
  start(G.byId[hash[0]] ? hash[0] : (G.byId[settings.game] ? settings.game : 'klondike'), hash[1] ? +hash[1] : undefined);
  addEventListener('hashchange', () => {
    const h = location.hash.slice(1).split('/');
    if (G.byId[h[0]] && !(st && st.def.id === h[0] && st.seed === +h[1])) start(h[0], h[1] ? +h[1] : undefined);
  });
  document.title = 'Arcana Solitaire · ' + G.list.length + ' ' + t('games');
})();
