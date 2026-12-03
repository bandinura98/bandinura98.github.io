/* ═══════════════════════════════════════════════════════════
   Solitaire rules engine. Pure logic, no DOM: every game is a
   configuration object (see games.js) interpreted by this file.
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const RED = [false, true, true, false];          // ♠ ♥ ♦ ♣
  const isRed = (c) => RED[c.suit];

  /* deterministic RNG so a deal can be replayed */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /* ── building rules ───────────────────────────────────── */
  function relOk(rel, a, b) {
    switch (rel) {
      case 'alt': return isRed(a) !== isRed(b);
      case 'suit': return a.suit === b.suit;
      case 'color': return isRed(a) === isRed(b);
      case 'diff-suit': return a.suit !== b.suit;
      case 'any': return true;
      default: return false;
    }
  }
  function rankOk(dir, wrap, a, b) {
    const down = b.rank === a.rank - 1 || (wrap && a.rank === 1 && b.rank === 13);
    const up = b.rank === a.rank + 1 || (wrap && a.rank === 13 && b.rank === 1);
    return dir === -1 ? down : dir === 1 ? up : (down || up);
  }
  /* can card b be placed on card a under rule {rel, dir, wrap} */
  function builds(rule, a, b) {
    if (!rule || rule.rel === 'none') return false;
    return relOk(rule.rel, a, b) && rankOk(rule.dir == null ? -1 : rule.dir, !!rule.wrap, a, b);
  }

  /* ── deal ─────────────────────────────────────────────── */
  function makeDeck(def) {
    const cards = [];
    const decks = def.decks || 1;
    const suits = def.suits || [0, 1, 2, 3];
    const total = 52 * decks;
    let id = 0;
    while (cards.length < total) {
      for (const s of suits) {
        for (let r = 1; r <= 13; r++) {
          if (cards.length < total) cards.push({ id: id++, rank: r, suit: s, up: false });
        }
      }
    }
    return cards;
  }

  function newGame(def, seed) {
    seed = seed == null ? Math.floor(Math.random() * 1e9) : seed;
    const rand = rng(seed);
    const all = makeDeck(def);
    const deck = shuffle(all.slice(), rand);
    const st = {
      def, seed, rand, cards: all, piles: [], moves: 0, history: [],
      redealsLeft: def.stock && def.stock.redeals != null ? def.stock.redeals : 0,
      fanRedeals: def.redeal ? def.redeal.times : 0,
      won: false, msg: null
    };
    const P = (kind, x, y, extra) => { const p = Object.assign({ kind, x, y, cards: [], i: st.piles.length }, extra); st.piles.push(p); return p; };
    const L = def.layout;

    /* foundations */
    const F = def.found || {};
    const fCount = F.count != null ? F.count : 4 * (def.decks || 1);
    L.found.forEach((pos, k) => { if (k < fCount) P('found', pos[0], pos[1], { conf: F }); });
    /* stock + waste */
    if (L.stock) P('stock', L.stock[0], L.stock[1]);
    if (L.waste) P('waste', L.waste[0], L.waste[1], { fan: def.stock && def.stock.draw > 1 ? 'right3' : 'none' });
    /* cells */
    (L.cells || []).forEach((pos) => P('cell', pos[0], pos[1]));
    /* reserve */
    if (L.reserve) P('reserve', L.reserve[0], L.reserve[1], { fan: def.reserve.open ? 'right' : 'none', conf: def.reserve });
    /* tableau */
    const T = def.tab || {};
    (L.tab || []).forEach((pos) => P('tab', pos[0], pos[1], { fan: pos[2] || T.fan || 'down', conf: T }));
    /* slots (pyramid, tri peaks): [x, y, blockers...] */
    (L.slots || []).forEach((pos) => P('slot', pos[0], pos[1], { blockers: [], row: pos[2] }));
    if (L.slots) {
      const slots = st.piles.filter((p) => p.kind === 'slot');
      for (const a of slots) for (const b of slots) {
        if (b.row === a.row + 1 && Math.abs(b.x - a.x) < 0.51 && Math.abs(b.x - a.x) > 0.49) a.blockers.push(b.i);
      }
    }

    const draw = () => deck.pop();
    const pilesOf = (k) => st.piles.filter((p) => p.kind === k);

    /* aces out first */
    if (def.acesOut) {
      const fs = pilesOf('found');
      for (let n = deck.length - 1, k = 0; n >= 0; n--) {
        if (deck[n].rank === 1) { const c = deck.splice(n, 1)[0]; c.up = true; fs[k++].cards.push(c); }
      }
    }
    /* reserve */
    if (def.reserve) {
      const r = pilesOf('reserve')[0];
      for (let n = 0; n < def.reserve.size; n++) { const c = draw(); c.up = !!def.reserve.open; r.cards.push(c); }
      if (r.cards.length) r.cards[r.cards.length - 1].up = true;
    }
    /* tableau */
    const tabs = pilesOf('tab');
    tabs.forEach((p, i) => {
      const n = Array.isArray(T.deal) ? T.deal[i] : T.deal;
      const down = Array.isArray(T.down) ? T.down[i] : typeof T.down === 'function' ? T.down(i, n) : (T.down || 0);
      for (let k = 0; k < n; k++) { const c = draw(); if (!c) break; c.up = k >= down; p.cards.push(c); }
    });
    /* canfield-style random base */
    if (F.base === 'deal') {
      const c = draw(); c.up = true; const f0 = pilesOf('found')[0]; f0.cards.push(c); st.base = c.rank;
    } else st.base = F.base || 1;
    /* slots */
    const slots = pilesOf('slot');
    slots.forEach((p) => { const c = draw(); p.cards.push(c); });
    /* cells pre-filled */
    if (def.cellsFill) pilesOf('cell').slice(0, def.cellsFill).forEach((p) => { const c = draw(); c.up = true; p.cards.push(c); });
    /* waste start card */
    if (def.wasteStart) { const w = pilesOf('waste')[0]; const c = draw(); c.up = true; w.cards.push(c); }
    /* stock gets the rest */
    const sp = pilesOf('stock')[0];
    if (sp) while (deck.length) { const c = draw(); c.up = false; sp.cards.unshift(c); }
    if (deck.length) throw new Error(def.id + ': ' + deck.length + ' cards left undealt');

    if (def.kingsBottom) tabs.forEach((p) => {
      const ks = p.cards.filter((c) => c.rank === 13), rest = p.cards.filter((c) => c.rank !== 13);
      p.cards = ks.concat(rest);
    });
    after(st);
    st.history = [];
    return st;
  }

  /* ── queries ──────────────────────────────────────────── */
  const top = (p) => p.cards[p.cards.length - 1];
  const blocked = (st, p) => p.blockers && p.blockers.some((b) => st.piles[b].cards.length);

  function maxMovable(st, toEmpty) {
    const free = st.piles.filter((p) => p.kind === 'cell' && !p.cards.length).length;
    let empty = st.piles.filter((p) => p.kind === 'tab' && !p.cards.length).length;
    if (toEmpty) empty--;
    return (free + 1) * Math.pow(2, Math.max(0, empty));
  }

  function canPick(st, pi, ci) {
    const p = st.piles[pi], c = p.cards[ci];
    if (!c || !c.up || st.won) return false;
    const last = ci === p.cards.length - 1;
    switch (p.kind) {
      case 'waste': case 'cell': return last;
      case 'reserve': return p.conf.open ? true : last;
      case 'slot': return last && !blocked(st, p);
      case 'found': return !!st.def.foundTakeBack && last;
      case 'tab': {
        if (last) return true;
        const seq = p.conf.seq || p.conf.build && p.conf.build.rel;
        if (!seq || seq === 'none') return false;
        if (seq === 'any-up') return true;
        const rule = { rel: seq, dir: p.conf.build.dir, wrap: p.conf.build.wrap };
        for (let k = ci; k < p.cards.length - 1; k++) {
          if (!p.cards[k + 1].up || !builds(rule, p.cards[k], p.cards[k + 1])) return false;
        }
        return true;
      }
      default: return false;
    }
  }
  function moving(st, pi, ci) {
    const p = st.piles[pi];
    return p.kind === 'reserve' && p.conf.open ? [p.cards[ci]] : p.cards.slice(ci);
  }

  function pairable(st, a, b) { return a.rank + b.rank === 13; }
  function acesHigh(r) { return r === 1 ? 14 : r; }

  function accepts(st, cards, from, to) {
    if (from === to) return false;
    const d = st.piles[to], def = st.def, c = cards[0], t = top(d);
    switch (d.kind) {
      case 'found': {
        const F = d.conf;
        if (F.spider || cards.length !== 1) return false;
        if (F.discard === 'acesup') {
          const src = st.piles[from];
          return src.kind === 'tab' && st.piles.some((p) => p.kind === 'tab' && p.i !== from && top(p) &&
            top(p).suit === c.suit && acesHigh(top(p).rank) > acesHigh(c.rank));
        }
        if (F.discard === 'pyramid') return c.rank === 13;
        if (!t) return c.rank === st.base && (!F.suitOrder || true);
        return relOk(F.rel || 'suit', t, c) && rankOk(F.dir || 1, !!F.wrap, t, c);
      }
      case 'tab': {
        const T = d.conf;
        if (T.noBuild) {
          return !d.cards.length && cards.length === 1 && T.empty !== 'none' && (T.empty !== 'K' || c.rank === 13);
        }
        if (!d.cards.length) {
          if (T.empty === 'none') return false;
          if (T.empty === 'K' && c.rank !== 13) return false;
          if (T.super && cards.length > maxMovable(st, true)) return false;
          if (T.emptySingle && cards.length > 1) return false;
          return true;
        }
        if (!t.up) return false;
        if (T.super && cards.length > maxMovable(st, false)) return false;
        if (T.max && d.cards.length + cards.length > T.max) return false;
        return builds(T.build, t, c);
      }
      case 'cell': return cards.length === 1 && !d.cards.length;
      case 'waste': {
        const W = def.wasteAccept;
        if (!W || cards.length !== 1 || !t) return false;
        if (W === 'pair13') return pairable(st, t, c);
        if (W === 'pm1') return Math.abs(t.rank - c.rank) === 1;
        if (W === 'pm1wrap') return Math.abs(t.rank - c.rank) === 1 || Math.abs(t.rank - c.rank) === 12;
        return false;
      }
      case 'slot': return def.pairs13 && cards.length === 1 && t && !blocked(st, d) && pairable(st, t, c);
      default: return false;
    }
  }

  /* ── history ──────────────────────────────────────────── */
  function snap(st) {
    return {
      piles: st.piles.map((p) => p.cards.map((c) => c.id * 2 + (c.up ? 1 : 0))),
      moves: st.moves, redealsLeft: st.redealsLeft, fanRedeals: st.fanRedeals, base: st.base
    };
  }
  function undo(st) {
    const h = st.history.pop();
    if (!h) return false;
    h.piles.forEach((arr, i) => {
      st.piles[i].cards = arr.map((v) => { const c = st.cards[v >> 1]; c.up = !!(v & 1); return c; });
    });
    st.moves = h.moves; st.redealsLeft = h.redealsLeft; st.fanRedeals = h.fanRedeals; st.base = h.base;
    st.won = false;
    return true;
  }

  /* ── actions ──────────────────────────────────────────── */
  function move(st, from, ci, to) {
    const cards = moving(st, from, ci);
    if (!canPick(st, from, ci) || !accepts(st, cards, from, to)) return false;
    st.history.push(snap(st));
    const src = st.piles[from], dst = st.piles[to];
    // pair-off (pyramid): both cards leave for the discard pile
    if ((dst.kind === 'slot' || dst.kind === 'waste') && st.def.pairs13) {
      const disc = st.piles.find((p) => p.kind === 'found');
      src.cards.splice(src.cards.indexOf(cards[0]), 1);
      disc.cards.push(cards[0], dst.cards.pop());
    } else {
      for (const c of cards) src.cards.splice(src.cards.indexOf(c), 1);
      dst.cards.push(...cards);
    }
    st.moves++;
    after(st);
    return true;
  }

  function stockClick(st) {
    const def = st.def, S = def.stock;
    const sp = st.piles.find((p) => p.kind === 'stock');
    if (!sp || !S || st.won) return false;
    const waste = st.piles.find((p) => p.kind === 'waste');
    if (!sp.cards.length) {
      if (S.to === 'waste' && waste.cards.length > (def.wasteStart ? 0 : 0) && st.redealsLeft > 0) {
        st.history.push(snap(st));
        while (waste.cards.length) { const c = waste.cards.pop(); c.up = false; sp.cards.push(c); }
        st.redealsLeft--; st.moves++;
        after(st);
        return true;
      }
      return false;
    }
    if (S.to === 'waste') {
      st.history.push(snap(st));
      for (let k = 0; k < (S.draw || 1) && sp.cards.length; k++) { const c = sp.cards.pop(); c.up = true; waste.cards.push(c); }
    } else if (S.to === 'tab') {
      const tabs = st.piles.filter((p) => p.kind === 'tab').slice(0, S.targets || 99);
      if (S.noEmpty && tabs.some((p) => !p.cards.length)) { st.msg = 'fillEmpty'; return false; }
      st.history.push(snap(st));
      for (const p of tabs) { if (!sp.cards.length) break; const c = sp.cards.pop(); c.up = true; p.cards.push(c); }
    }
    st.moves++;
    after(st);
    return true;
  }

  /* gather the tableau and deal it again (La Belle Lucie, Cruel...) */
  function redeal(st) {
    const R = st.def.redeal;
    if (!R || st.fanRedeals <= 0 || st.won) return false;
    st.history.push(snap(st));
    const tabs = st.piles.filter((p) => p.kind === 'tab');
    let pool = [];
    tabs.forEach((p) => { pool = pool.concat(p.cards); p.cards = []; });
    if (R.shuffle) shuffle(pool, st.rand);
    let k = 0;
    for (const p of tabs) {
      for (let n = 0; n < R.per && k < pool.length; n++) { const c = pool[k++]; c.up = true; p.cards.push(c); }
      if (k >= pool.length) break;
    }
    st.fanRedeals--; st.moves++;
    after(st);
    return true;
  }

  function flipTop(st, pi) {
    const p = st.piles[pi], t = top(p);
    if (p.kind !== 'tab' || !t || t.up) return false;
    st.history.push(snap(st));
    t.up = true; st.moves++;
    after(st);
    return true;
  }

  /* bookkeeping after every change */
  function after(st) {
    const def = st.def;
    for (const p of st.piles) {
      if (p.kind === 'tab' && !def.manualFlip) { const t = top(p); if (t && !t.up) t.up = true; }
      if (p.kind === 'slot') { const t = top(p); if (t) t.up = def.slotsOpen || !blocked(st, p); }
      if (p.kind === 'reserve') { const t = top(p); if (t) t.up = true; }
    }
    // spider: complete K..A suit runs leave the tableau
    if (def.found && def.found.spider) {
      let again = true;
      while (again) {
        again = false;
        for (const p of st.piles) {
          if (p.kind !== 'tab' || p.cards.length < 13) continue;
          const run = p.cards.slice(-13);
          if (run[0].rank !== 13 || !run.every((c, k) => c.up && c.suit === run[0].suit && c.rank === 13 - k)) continue;
          const f = st.piles.find((q) => q.kind === 'found' && !q.cards.length);
          if (!f) continue;
          p.cards.splice(-13, 13);
          f.cards.push(...run.reverse());
          const t = top(p); if (t) t.up = true;
          again = true;
        }
      }
    }
    // canfield: an empty tableau pile is filled from the reserve
    if (def.tab && def.tab.autoFill) {
      const r = st.piles.find((p) => p.kind === 'reserve');
      for (const p of st.piles) {
        if (p.kind === 'tab' && !p.cards.length && r && r.cards.length) { const c = r.cards.pop(); c.up = true; p.cards.push(c); }
      }
      if (r && top(r)) top(r).up = true;
    }
    st.won = isWon(st);
  }

  function isWon(st) {
    const w = st.def.win || 'found';
    const count = (k) => st.piles.filter((p) => p.kind === k).reduce((n, p) => n + p.cards.length, 0);
    if (w === 'found') return count('found') === st.cards.length;
    if (w === 'tab-empty') return count('tab') === 0;
    if (w === 'slots-empty') return count('slot') === 0;
    if (w === 'acesup') return count('found') === st.cards.length - 4 * (st.def.decks || 1);
    return false;
  }

  /* ── helpers for the UI ───────────────────────────────── */
  function targets(st, pi, ci) {
    const cards = moving(st, pi, ci), out = [];
    if (!canPick(st, pi, ci)) return out;
    for (const d of st.piles) if (accepts(st, cards, pi, d.i)) out.push(d.i);
    return out;
  }
  /* the best place for a clicked card */
  function smartTarget(st, pi, ci) {
    const ts = targets(st, pi, ci);
    if (!ts.length) return -1;
    const rank = (i) => {
      const d = st.piles[i];
      if (d.kind === 'found') return 0;
      if (d.kind === 'slot' || d.kind === 'waste') return 0.5;
      if (d.kind === 'tab' && d.cards.length) return 1;
      if (d.kind === 'tab') return st.piles[pi].kind === 'tab' && ci === 0 ? 9 : 2;
      return 3; // cell
    };
    ts.sort((a, b) => rank(a) - rank(b));
    return rank(ts[0]) >= 9 ? -1 : ts[0];
  }

  /* a card that can safely go home without hurting the game */
  function autoMove(st) {
    const F = st.def.found || {};
    if (st.def.noAuto || F.spider || F.discard || (F.dir || 1) !== 1 || st.base !== 1 || F.wrap) return null;
    const fs = st.piles.filter((p) => p.kind === 'found');
    const lowest = (red) => {
      const ranks = [0, 1, 2, 3].filter((s) => RED[s] === red).map((s) => {
        const tops = fs.filter((f) => f.cards.length && f.cards[0].suit === s).map((f) => top(f).rank);
        const nDecks = st.def.decks || 1;
        while (tops.length < nDecks) tops.push(0);
        return Math.min(...tops);
      });
      return Math.min(...ranks);
    };
    for (const p of st.piles) {
      if (!['tab', 'waste', 'cell', 'reserve'].includes(p.kind) || !p.cards.length) continue;
      const ci = p.cards.length - 1, c = p.cards[ci];
      if (!c.up || !canPick(st, p.i, ci)) continue;
      const tabRel = st.def.tab && st.def.tab.build && st.def.tab.build.rel;
      const safe = c.rank <= 2 || (tabRel === 'alt' && c.rank <= lowest(!isRed(c)) + 1);
      if (!safe) continue;
      const f = fs.find((d) => accepts(st, [c], p.i, d.i));
      if (f) return { from: p.i, ci, to: f.i };
    }
    return null;
  }

  /* every card face-up, nothing left to deal: finish for the player */
  function canFinish(st) {
    const F = st.def.found || {};
    if (F.spider || F.discard || st.def.win !== undefined && st.def.win !== 'found') return false;
    const sp = st.piles.find((p) => p.kind === 'stock');
    const wp = st.piles.find((p) => p.kind === 'waste');
    if ((sp && sp.cards.length) || (wp && wp.cards.length > 1)) return false;
    return st.piles.every((p) => p.kind !== 'tab' || p.cards.every((c) => c.up)) &&
      st.piles.some((p) => p.kind !== 'found' && p.cards.length);
  }
  function finishStep(st) {
    for (const p of st.piles) {
      if (p.kind === 'found' || !p.cards.length) continue;
      const ci = p.cards.length - 1;
      if (!canPick(st, p.i, ci)) continue;
      const f = st.piles.find((d) => d.kind === 'found' && accepts(st, [p.cards[ci]], p.i, d.i));
      if (f) return { from: p.i, ci, to: f.i };
    }
    return null;
  }

  function hint(st) {
    let best = null;
    for (const p of st.piles) {
      if (!p.cards.length || p.kind === 'stock' || p.kind === 'found') continue;
      for (let ci = 0; ci < p.cards.length; ci++) {
        if (!canPick(st, p.i, ci)) continue;
        for (const to of targets(st, p.i, ci)) {
          const d = st.piles[to];
          let s = 1;
          if (d.kind === 'found') s = 6;
          else if (d.kind === 'slot' || d.kind === 'waste') s = 5;
          else if (d.kind === 'tab' && d.cards.length) s = 3;
          else if (d.kind === 'tab') s = p.kind === 'tab' && ci === 0 ? -1 : 1.5;
          else if (d.kind === 'cell') s = 0.5;
          if (p.kind === 'tab' && ci > 0 && !p.cards[ci - 1].up) s += 3;
          if (p.kind === 'tab' && ci > 0 && p.cards[ci - 1].up && d.kind === 'tab' && d.cards.length &&
              builds(p.conf.build, p.cards[ci - 1], p.cards[ci])) s = 0.2;   // pointless shuffle between piles
          if (s > 0 && (!best || s > best.s)) best = { from: p.i, ci, to, s };
        }
      }
    }
    if (best) return best;
    const sp = st.piles.find((p) => p.kind === 'stock');
    if (sp && (sp.cards.length || (st.def.stock.to === 'waste' && st.redealsLeft > 0))) return { stock: sp.i };
    if (st.def.redeal && st.fanRedeals > 0) return { redeal: true };
    return null;
  }

  root.SolEngine = { newGame, canPick, moving, accepts, move, stockClick, redeal, flipTop, undo, targets, smartTarget,
    autoMove, canFinish, finishStep, hint, isRed, blocked, top };
})(typeof window !== 'undefined' ? window : globalThis);
