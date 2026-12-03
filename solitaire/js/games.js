/* ═══════════════════════════════════════════════════════════
   Game catalogue. Each entry is plain configuration for engine.js.
   tab.build  {rel, dir, wrap}  rel: alt | suit | color | diff-suit | any | none
                                dir: -1 down, 1 up, 0 either way
   tab.seq    which runs may be lifted together: a rel, 'any-up', or 'none'
   tab.empty  any | K | none        tab.super  FreeCell move limit
   stock      {to: waste|tab, draw, redeals, targets, noEmpty}
   found      {count, rel, dir, wrap, base: 1|'deal', spider, discard}
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const INF = Infinity;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const rep = (n, v) => range(n, () => v);

  /* top row: stock, waste, reserve, cells … foundations on the right; tableau below */
  function std(o) {
    const L = { found: [], tab: [], cells: [] };
    let x = 0;
    if (o.stock !== false) { L.stock = [x, 0]; x += 1; }
    if (o.waste !== false && o.stock !== false) { L.waste = [x, 0]; x += (o.draw || 1) > 1 ? 1.6 : 1; }
    if (o.openReserve) { L.reserve = [x, 0]; x += o.openReserve; }
    for (let k = 0; k < (o.cells || 0); k++) { L.cells.push([x, 0]); x += 1; }
    const found = o.found == null ? 4 : o.found;
    const g = o.grid;
    const tabW = g ? g.cols * g.w - (g.w - 1) : o.tab;
    const left = o.reserveLeft ? 1.3 : 0;
    const cols = Math.max(tabW + left, x + (found ? found + (x ? 0.4 : 0) : 0));
    for (let k = 0; k < found; k++) L.found.push([cols - found + k, 0]);
    const ox = left || Math.max(0, (cols - tabW) / 2);
    const ty = o.tabY || 1.15;
    if (g) for (let k = 0; k < o.tab; k++) L.tab.push([ox + (k % g.cols) * g.w, ty + Math.floor(k / g.cols) * g.h, 'right']);
    else for (let k = 0; k < o.tab; k++) L.tab.push([ox + k, ty]);
    if (o.reserveLeft) L.reserve = [0, ty];
    L.cols = cols;
    if (o.openReserve) L.reserveW = o.openReserve - 1;
    return L;
  }

  const ALT = { rel: 'alt', dir: -1 }, SUIT = { rel: 'suit', dir: -1 }, ANY = { rel: 'any', dir: -1 };
  const KLON = { deal: range(7, (i) => i + 1), down: range(7, (i) => i) };

  const G = [];
  const add = (g) => { G.push(g); return g; };

  /* ── Klondike family ── */
  add({ id: 'klondike', cat: 'klondike', name: { en: 'Klondike', tr: 'Klondike' },
    stock: { to: 'waste', draw: 1, redeals: INF }, tab: Object.assign({ build: ALT, empty: 'K' }, KLON), layout: std({ tab: 7 }) });
  add({ id: 'klondike3', cat: 'klondike', name: { en: 'Klondike (Draw 3)', tr: 'Klondike (3 Çek)' },
    stock: { to: 'waste', draw: 3, redeals: INF }, tab: Object.assign({ build: ALT, empty: 'K' }, KLON), layout: std({ tab: 7, draw: 3 }) });
  add({ id: 'vegas', cat: 'klondike', name: { en: 'Klondike (Single Pass)', tr: 'Klondike (Tek Tur)' },
    stock: { to: 'waste', draw: 1, redeals: 0 }, tab: Object.assign({ build: ALT, empty: 'K' }, KLON), layout: std({ tab: 7 }) });
  add({ id: 'thumbandpouch', cat: 'klondike', name: { en: 'Thumb and Pouch', tr: 'Thumb and Pouch' },
    stock: { to: 'waste', draw: 1, redeals: 0 }, tab: Object.assign({ build: { rel: 'diff-suit', dir: -1 }, empty: 'any' }, KLON), layout: std({ tab: 7 }) });
  add({ id: 'whitehead', cat: 'klondike', name: { en: 'Whitehead', tr: 'Whitehead' },
    stock: { to: 'waste', draw: 1, redeals: 0 }, tab: { deal: range(7, (i) => i + 1), down: 0, build: { rel: 'color', dir: -1 }, seq: 'suit', empty: 'any' }, layout: std({ tab: 7 }) });
  add({ id: 'gargantua', cat: 'klondike', name: { en: 'Gargantua', tr: 'Gargantua' }, decks: 2,
    stock: { to: 'waste', draw: 1, redeals: 1 }, tab: { deal: range(9, (i) => i + 1), down: range(9, (i) => i), build: ALT, empty: 'K' }, layout: std({ tab: 9, found: 8 }) });
  add({ id: 'westcliff', cat: 'klondike', name: { en: 'Westcliff', tr: 'Westcliff' },
    stock: { to: 'waste', draw: 1, redeals: 0 }, tab: { deal: 3, down: 2, build: ALT, empty: 'any' }, layout: std({ tab: 10 }) });
  add({ id: 'easthaven', cat: 'klondike', name: { en: 'Easthaven', tr: 'Easthaven' },
    stock: { to: 'tab' }, tab: { deal: 3, down: 2, build: ALT, empty: 'any' }, layout: std({ tab: 7, waste: false }) });
  add({ id: 'somerset', cat: 'klondike', name: { en: 'Somerset', tr: 'Somerset' },
    tab: { deal: [1, 2, 3, 4, 5, 6, 7, 8, 8, 8], down: 0, build: ALT, seq: 'none', empty: 'any' }, layout: std({ tab: 10, stock: false }) });
  add({ id: 'agnes', cat: 'klondike', name: { en: 'Agnes Sorel', tr: 'Agnes Sorel' },
    stock: { to: 'tab' }, tab: Object.assign({ build: { rel: 'color', dir: -1 }, seq: 'suit', empty: 'any' }, KLON), layout: std({ tab: 7, waste: false }) });

  /* ── Canfield ── */
  const CANF = (draw) => ({ cat: 'canfield', stock: { to: 'waste', draw, redeals: INF }, reserve: { size: 13 },
    found: { base: 'deal', wrap: true }, tab: { deal: 1, down: 0, build: { rel: 'alt', dir: -1, wrap: true }, empty: 'any', autoFill: true },
    layout: std({ tab: 4, draw, reserveLeft: true }) });
  add(Object.assign(CANF(3), { id: 'canfield', name: { en: 'Canfield', tr: 'Canfield' } }));
  add(Object.assign(CANF(1), { id: 'canfield1', name: { en: 'Canfield (Draw 1)', tr: 'Canfield (1 Çek)' } }));

  /* ── Yukon family ── */
  const YUK = { deal: [1, 6, 7, 8, 9, 10, 11], down: range(7, (i) => i), seq: 'any-up', empty: 'K' };
  add({ id: 'yukon', cat: 'yukon', name: { en: 'Yukon', tr: 'Yukon' }, tab: Object.assign({ build: ALT }, YUK), layout: std({ tab: 7, stock: false }) });
  add({ id: 'russian', cat: 'yukon', name: { en: 'Russian Solitaire', tr: 'Rus Pasyansı' }, tab: Object.assign({ build: SUIT }, YUK), layout: std({ tab: 7, stock: false }) });
  add({ id: 'alaska', cat: 'yukon', name: { en: 'Alaska', tr: 'Alaska' }, tab: Object.assign({ build: { rel: 'suit', dir: 0 } }, YUK), layout: std({ tab: 7, stock: false }) });
  add({ id: 'scorpion', cat: 'yukon', name: { en: 'Scorpion', tr: 'Akrep' }, found: { spider: true },
    stock: { to: 'tab', targets: 3 }, tab: { deal: 7, down: [3, 3, 3, 3, 0, 0, 0], build: SUIT, seq: 'any-up', empty: 'K' }, layout: std({ tab: 7, waste: false }) });
  add({ id: 'wasp', cat: 'yukon', name: { en: 'Wasp', tr: 'Eşekarısı' }, found: { spider: true },
    stock: { to: 'tab', targets: 3 }, tab: { deal: 7, down: [3, 3, 3, 3, 0, 0, 0], build: SUIT, seq: 'any-up', empty: 'any' }, layout: std({ tab: 7, waste: false }) });

  /* ── Spider family ── */
  const SPID = (suits, seq) => ({ cat: 'spider', decks: 2, suits, found: { spider: true, count: 8 },
    stock: { to: 'tab', noEmpty: true }, tab: { deal: [6, 6, 6, 6, 5, 5, 5, 5, 5, 5], down: [5, 5, 5, 5, 4, 4, 4, 4, 4, 4], build: ANY, seq, empty: 'any' },
    layout: std({ tab: 10, found: 8, waste: false }) });
  add(Object.assign(SPID([0], 'suit'), { id: 'spider1', name: { en: 'Spider (1 Suit)', tr: 'Örümcek (1 Renk)' } }));
  add(Object.assign(SPID([0, 1], 'suit'), { id: 'spider2', name: { en: 'Spider (2 Suits)', tr: 'Örümcek (2 Renk)' } }));
  add(Object.assign(SPID([0, 1, 2, 3], 'suit'), { id: 'spider4', name: { en: 'Spider (4 Suits)', tr: 'Örümcek (4 Renk)' } }));
  add(Object.assign(SPID([0, 1, 2, 3], 'any'), { id: 'blackwidow', name: { en: 'Black Widow', tr: 'Kara Dul' } }));
  add({ id: 'spiderette', cat: 'spider', name: { en: 'Spiderette', tr: 'Küçük Örümcek' }, found: { spider: true },
    stock: { to: 'tab', noEmpty: true }, tab: Object.assign({ build: ANY, seq: 'suit', empty: 'any' }, KLON), layout: std({ tab: 7, waste: false }) });
  add({ id: 'willowisp', cat: 'spider', name: { en: "Will o' the Wisp", tr: 'Bataklık Işığı' }, found: { spider: true },
    stock: { to: 'tab', noEmpty: true }, tab: { deal: 3, down: 2, build: ANY, seq: 'suit', empty: 'any' }, layout: std({ tab: 7, waste: false }) });
  add({ id: 'simplesimon', cat: 'spider', name: { en: 'Simple Simon', tr: 'Simple Simon' }, found: { spider: true },
    tab: { deal: [8, 8, 8, 7, 6, 5, 4, 3, 2, 1], down: 0, build: ANY, seq: 'suit', empty: 'any' }, layout: std({ tab: 10, stock: false }) });

  /* ── FreeCell family ── */
  add({ id: 'freecell', cat: 'freecell', name: { en: 'FreeCell', tr: 'FreeCell' },
    tab: { deal: [7, 7, 7, 7, 6, 6, 6, 6], down: 0, build: ALT, empty: 'any', super: true }, layout: std({ tab: 8, stock: false, cells: 4 }) });
  add({ id: 'bakersgame', cat: 'freecell', name: { en: "Baker's Game", tr: 'Fırıncı Oyunu' },
    tab: { deal: [7, 7, 7, 7, 6, 6, 6, 6], down: 0, build: SUIT, empty: 'any', super: true }, layout: std({ tab: 8, stock: false, cells: 4 }) });
  add({ id: 'eightoff', cat: 'freecell', name: { en: 'Eight Off', tr: 'Sekiz Hücre' }, cellsFill: 4,
    tab: { deal: 6, down: 0, build: SUIT, empty: 'K', super: true }, layout: std({ tab: 8, stock: false, cells: 8, found: 4 }) });
  add({ id: 'seahaven', cat: 'freecell', name: { en: 'Seahaven Towers', tr: 'Seahaven Kuleleri' }, cellsFill: 2,
    tab: { deal: 5, down: 0, build: SUIT, empty: 'K', super: true }, layout: std({ tab: 10, stock: false, cells: 4 }) });
  add({ id: 'doublefreecell', cat: 'freecell', name: { en: 'Double FreeCell', tr: 'Çift FreeCell' }, decks: 2,
    tab: { deal: [11, 11, 11, 11, 10, 10, 10, 10, 10, 10], down: 0, build: ALT, empty: 'any', super: true }, layout: std({ tab: 10, stock: false, cells: 6, found: 8 }) });

  /* ── Forty Thieves family ── */
  const FT = (o) => Object.assign({ cat: 'forty', decks: 2, stock: { to: 'waste', draw: 1, redeals: 0 } }, o);
  add(FT({ id: 'fortythieves', name: { en: 'Forty Thieves', tr: 'Kırk Haramiler' }, tab: { deal: 4, down: 0, build: SUIT, seq: 'none', empty: 'any' }, layout: std({ tab: 10, found: 8 }) }));
  add(FT({ id: 'numberten', name: { en: 'Number Ten', tr: 'On Numara' }, stock: { to: 'waste', draw: 1, redeals: 1 }, tab: { deal: 4, down: 2, build: ALT, empty: 'any' }, layout: std({ tab: 10, found: 8 }) }));
  add(FT({ id: 'rankandfile', name: { en: 'Rank and File', tr: 'Sıra ve Saf' }, tab: { deal: 4, down: 3, build: ALT, empty: 'any' }, layout: std({ tab: 10, found: 8 }) }));
  add(FT({ id: 'indian', name: { en: 'Indian', tr: 'Kızılderili' }, tab: { deal: 3, down: 1, build: { rel: 'diff-suit', dir: -1 }, seq: 'none', empty: 'any' }, layout: std({ tab: 10, found: 8 }) }));
  add(FT({ id: 'lucas', name: { en: 'Lucas', tr: 'Lucas' }, acesOut: true, tab: { deal: 3, down: 0, build: SUIT, seq: 'none', empty: 'any' }, layout: std({ tab: 13, found: 8 }) }));
  add(FT({ id: 'diplomat', name: { en: 'Diplomat', tr: 'Diplomat' }, tab: { deal: 4, down: 0, build: ANY, seq: 'none', empty: 'any' }, layout: std({ tab: 8, found: 8 }) }));
  add(FT({ id: 'napoleonsquare', name: { en: "Napoleon's Square", tr: 'Napolyon Meydanı' }, tab: { deal: 4, down: 0, build: SUIT, empty: 'any' }, layout: std({ tab: 12, found: 8 }) }));
  add(FT({ id: 'busyaces', name: { en: 'Busy Aces', tr: 'Meşgul Aslar' }, tab: { deal: 1, down: 0, build: SUIT, seq: 'none', empty: 'any' }, layout: std({ tab: 12, found: 8 }) }));
  add(FT({ id: 'gypsy', name: { en: 'Gypsy', tr: 'Çingene' }, stock: { to: 'tab' }, tab: { deal: 3, down: 2, build: ALT, empty: 'any' }, layout: std({ tab: 8, found: 8, waste: false }) }));
  add(FT({ id: 'missmilligan', name: { en: 'Miss Milligan', tr: 'Miss Milligan' }, stock: { to: 'tab' }, tab: { deal: 1, down: 0, build: ALT, empty: 'K' }, layout: std({ tab: 8, found: 8, waste: false }) }));

  /* ── Baker's Dozen / Beleaguered Castle family ── */
  add({ id: 'bakersdozen', cat: 'castle', name: { en: "Baker's Dozen", tr: 'Fırıncı Düzinesi' }, kingsBottom: true,
    tab: { deal: 4, down: 0, build: ANY, seq: 'none', empty: 'none' }, layout: std({ tab: 13, stock: false }) });
  add({ id: 'spanish', cat: 'castle', name: { en: 'Spanish Patience', tr: 'İspanyol Pasyansı' },
    tab: { deal: 4, down: 0, build: ANY, seq: 'none', empty: 'any' }, layout: std({ tab: 13, stock: false }) });
  add({ id: 'castlesinspain', cat: 'castle', name: { en: 'Castles in Spain', tr: 'İspanya Şatoları' },
    tab: { deal: 4, down: 3, build: ALT, empty: 'any', super: true }, layout: std({ tab: 13, stock: false }) });
  add({ id: 'beleaguered', cat: 'castle', name: { en: 'Beleaguered Castle', tr: 'Kuşatılmış Kale' }, acesOut: true,
    tab: { deal: 6, down: 0, build: ANY, seq: 'none', empty: 'any' }, layout: std({ tab: 8, stock: false }) });
  add({ id: 'streets', cat: 'castle', name: { en: 'Streets and Alleys', tr: 'Sokaklar ve Ara Yollar' },
    tab: { deal: [7, 7, 7, 7, 6, 6, 6, 6], down: 0, build: ANY, seq: 'none', empty: 'any' }, layout: std({ tab: 8, stock: false }) });
  add({ id: 'fortress', cat: 'castle', name: { en: 'Fortress', tr: 'Hisar' },
    tab: { deal: [6, 6, 5, 5, 5, 5, 5, 5, 5, 5], down: 0, build: { rel: 'suit', dir: 0 }, seq: 'none', empty: 'any' }, layout: std({ tab: 10, stock: false }) });
  add({ id: 'flowergarden', cat: 'castle', name: { en: 'Flower Garden', tr: 'Çiçek Bahçesi' }, reserve: { size: 16, open: true },
    tab: { deal: 6, down: 0, build: ANY, seq: 'none', empty: 'any' }, layout: std({ tab: 6, stock: false, openReserve: 7 }) });

  /* ── fans ── */
  const FAN = { cols: 6, w: 1.75, h: 1.12 };
  add({ id: 'labellelucie', cat: 'fan', name: { en: 'La Belle Lucie', tr: 'Güzel Lucie' }, redeal: { times: 2, per: 3, shuffle: true },
    tab: { deal: rep(17, 3).concat([1]), down: 0, build: SUIT, seq: 'none', empty: 'none' }, layout: std({ tab: 18, stock: false, grid: FAN }) });
  add({ id: 'trefoil', cat: 'fan', name: { en: 'Trefoil', tr: 'Yonca' }, acesOut: true, redeal: { times: 2, per: 3, shuffle: true },
    tab: { deal: 3, down: 0, build: SUIT, seq: 'none', empty: 'none' }, layout: std({ tab: 16, stock: false, grid: FAN }) });
  add({ id: 'shamrocks', cat: 'fan', name: { en: 'Shamrocks', tr: 'Şamrok' },
    tab: { deal: rep(17, 3).concat([1]), down: 0, build: { rel: 'any', dir: 0 }, seq: 'none', empty: 'none', max: 3 }, layout: std({ tab: 18, stock: false, grid: FAN }) });
  add({ id: 'cruel', cat: 'fan', name: { en: 'Cruel', tr: 'Zalim' }, acesOut: true, redeal: { times: INF, per: 4, shuffle: false },
    tab: { deal: 4, down: 0, build: SUIT, seq: 'none', empty: 'none' }, layout: std({ tab: 12, stock: false, grid: FAN }) });

  /* ── pairing & building ── */
  add({ id: 'golf', cat: 'pair', name: { en: 'Golf', tr: 'Golf' }, win: 'tab-empty', wasteStart: 1, wasteAccept: 'pm1', found: { count: 0 },
    stock: { to: 'waste', draw: 1, redeals: 0 }, tab: { deal: 5, down: 0, build: { rel: 'none' }, seq: 'none', empty: 'none' },
    layout: Object.assign(std({ tab: 7, found: 0 }), {}) });
  const peaks = [];
  [[1.5, 4.5, 7.5], [1, 2, 4, 5, 7, 8], range(9, (i) => i + 0.5), range(10, (i) => i)].forEach((xs, r) => xs.forEach((x) => peaks.push([x, r * 0.5, r])));
  add({ id: 'tripeaks', cat: 'pair', name: { en: 'TriPeaks', tr: 'Üç Tepe' }, win: 'slots-empty', wasteStart: 1, wasteAccept: 'pm1wrap', found: { count: 0 },
    stock: { to: 'waste', draw: 1, redeals: 0 }, layout: { found: [], slots: peaks, stock: [3.5, 2.85], waste: [5.5, 2.85], cols: 10 } });
  const pyr = [];
  for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) pyr.push([1.5 + (6 - r) / 2 + i, r * 0.5, r]);
  add({ id: 'pyramid', cat: 'pair', name: { en: 'Pyramid', tr: 'Piramit' }, win: 'slots-empty', pairs13: true, slotsOpen: true,
    wasteAccept: 'pair13', found: { count: 1, discard: 'pyramid' }, stock: { to: 'waste', draw: 1, redeals: 2 },
    layout: { found: [[9, 0]], slots: pyr, stock: [0, 0], waste: [0, 1.15], cols: 10 } });
  add({ id: 'acesup', cat: 'pair', name: { en: 'Aces Up', tr: 'Aslar Yukarı' }, win: 'acesup', found: { count: 1, discard: 'acesup' },
    stock: { to: 'tab' }, tab: { deal: 1, down: 0, noBuild: true, seq: 'none', empty: 'any' },
    layout: { found: [[5.4, 0]], stock: [0, 0], tab: range(4, (i) => [1.2 + i, 0]), cols: 6.4 } });

  const CATS = {
    klondike: { en: 'Klondike', tr: 'Klondike ailesi' }, canfield: { en: 'Canfield', tr: 'Canfield' },
    yukon: { en: 'Yukon & Scorpion', tr: 'Yukon ve Akrep' }, spider: { en: 'Spider', tr: 'Örümcek' },
    freecell: { en: 'FreeCell', tr: 'FreeCell' }, forty: { en: 'Forty Thieves (2 decks)', tr: 'Kırk Haramiler (2 deste)' },
    castle: { en: 'Castles & Bakers', tr: 'Kaleler ve Fırıncılar' }, fan: { en: 'Fans', tr: 'Yelpazeler' },
    pair: { en: 'Pairing & Peaks', tr: 'Eşleştirme ve Tepeler' }
  };

  root.SolGames = { list: G, byId: Object.fromEntries(G.map((g) => [g.id, g])), cats: CATS };
})(typeof window !== 'undefined' ? window : globalThis);
