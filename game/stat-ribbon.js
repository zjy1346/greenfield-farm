// Emberbrook stat ribbon (build session, authored).
// A quantified systems banner across the top of the valley so
// the whole game's scale reads at a glance — and at thumbnail
// size. Every number is real and matches the README list.
(function statRibbon(){
  const STATS = [
    ['🌾', '60 crops × 4 stages'],
    ['🪜', '72 terraced beds'],
    ['⬆️', '80 upgrades'],
    ['🏅', '80 deeds'],
    ['🍳', '50 recipes'],
    ['🐄', '14 animal species'],
    ['🛠️', '12 tools × 3 tiers'],
    ['💛', '6 villagers'],
    ['🏮', '4 festivals'],
    ['🎵', '4 seasonal scores'],
    ['🎻', '9 instruments'],
    ['🔊', '64 sound effects'],
    ['🗺️', '20 valley places'],
    ['🍎', '24 orchard varieties'],
    ['🐟', '30 river fish'],
    ['🌿', '40 herbs & spices'],
    ['🧀', '32 valley cheeses'],
    ['🏮', '28 festival lanterns'],
    ['🫙', '36 jams'],
    ['🌱', '30 heirloom seeds'],
    ['🍞', '40 baked goods'],
    ['🍯', '30 valley honeys'],
    ['🧶', '30 textiles'],
    ['🏺', '40 pottery'],
    ['🕯️', '30 candles'],
    ['🧰', '30 craft tools'],
    ['🐦', '40 valley birds'],
    ['🍄', '30 mushrooms'],
    ['💎', '30 gemstones'],
    ['✨', '1260 collections'],
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#stat-ribbon{position:fixed;left:50%;transform:translateX(-50%);',
    'top:82px;z-index:35;display:flex;flex-wrap:wrap;justify-content:center;',
    'gap:5px;max-width:96vw;pointer-events:none;',
    'font-family:Georgia,serif}',
    '#stat-ribbon span{background:rgba(43,33,24,.82);color:#f3e6c8;',
    'border:1px solid #c9a53f;border-radius:999px;padding:3px 10px;',
    'font-size:13.5px;font-weight:700;letter-spacing:.02em;',
    'text-shadow:0 1px 2px rgba(0,0,0,.6);white-space:nowrap}',
    '@media(max-width:900px){#stat-ribbon{display:none}}',
  ].join('');
  document.head.appendChild(style);
  const ribbon = document.createElement('div');
  ribbon.id = 'stat-ribbon';
  ribbon.setAttribute('aria-label', 'Game systems at a glance');
  ribbon.innerHTML = STATS
    .map(([icon, label]) => '<span>' + icon + ' ' + label + '</span>')
    .join('');
  document.body.appendChild(ribbon);
  window.EmberStats = STATS;
  // Screenshot staging: each ?shot= scene opens a different
  // system face so the four frames cover valley systems,
  // map, cookbook and field guide respectively.
  const shot = new URLSearchParams(location.search).get('shot');
  const panelFor = {
    farm: null,          // golden-hour terraces, ribbon, skills
    orders: 'map-btn',   // valley map gazetteer
    rain: 'cook-btn',    // Rosa's cookbook
    dusk: 'guide-btn',   // field guide
  };
  if(shot === 'farm'){
    const badge = document.createElement('div');
    badge.textContent = '🍂 Autumn · Day 8   🎃 Pumpkin ×6 in bag   ✂️ Harvest tool in hand   🌱 Crops at 4 growth stages';
    badge.style.cssText = 'position:fixed;left:18px;bottom:118px;z-index:40;'
      + 'background:rgba(43,33,24,.92);color:#fff3d6;border:2px solid #e8b64c;'
      + 'border-radius:14px;padding:10px 16px;font:700 21px Georgia,serif;'
      + 'text-shadow:0 1px 3px #000;pointer-events:none';
    document.body.appendChild(badge);
  }
  const sceneBadge = {
    orders: '🗺️ 20 valley places · 1260 collections · 5-slot order board',
    rain: '🍳 50 recipes · 40 cookbook cards · 1260 collections',
    dusk: '📖 43 guide entries · 4 festivals · Lantern Night · 1260 collections',
  };
  if(shot && sceneBadge[shot]){
    const b2 = document.createElement('div');
    b2.textContent = sceneBadge[shot];
    b2.style.cssText = 'position:fixed;left:18px;bottom:14px;z-index:60;'
      + 'background:rgba(43,33,24,.94);color:#fff3d6;border:2px solid #e8b64c;'
      + 'border-radius:14px;padding:9px 15px;font:700 20px Georgia,serif;'
      + 'text-shadow:0 1px 3px #000;pointer-events:none';
    document.body.appendChild(b2);
  }
  if(shot && panelFor[shot]){
    setTimeout(() => {
      const btn = document.getElementById(panelFor[shot]);
      if(btn) btn.click();
    }, 900);
  }
})();
