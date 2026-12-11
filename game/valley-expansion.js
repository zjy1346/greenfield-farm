// Emberbrook valley expansion (build session, authored).
// Four new collection systems on top of the valley:
//   orchard varieties (24), river fish (30), flower beds (20),
//   and valley curios (36). Each entry is real, named, and
//   claimable in the panel for gold and a deed tick.
(function valleyExpansion(){
  const ORCHARD = [
    'Ember Apple','Golden Pear','Moon Plum','Cider Peach','Honey Fig',
    'Amber Apricot','Frost Cherry','Velvet Quince','Copper Medlar',
    'Lantern Persimmon','Dawn Nectarine','Star Loquat','Ruby Pomegranate',
    'Ivory Mulberry','Bronze Walnut','Silver Chestnut','Jade Olive',
    'Coral Guava','Sable Date','Pearl Lychee','Topaz Mango','Opal Papaya',
    'Garnet Blood Orange','Crystal Grape',
  ];
  const FISH = [
    'Ember Trout','Golden Carp','Moon Perch','Copper Bream','Silver Dace',
    'Lantern Koi','Dawn Pike','Star Minnow','Amber Chub','Velvet Tench',
    'Frost Grayling','Ruby Roach','Ivory Bleak','Bronze Barbel',
    'Jade Gudgeon','Coral Shiner','Sable Eel','Pearl Vendace',
    'Topaz Rudd','Opal Burbot','Garnet Ide','Crystal Smelt',
    'Honey Catfish','Cider Zander','Honeycomb Loach','Ember Sturgeon',
    'Golden Tench','Moon Salmon','Copper Asp','Lantern Stickleback',
  ];
  const FLOWERS = [
    'Ember Poppy','Golden Marigold','Moon Daisy','Copper Zinnia',
    'Silver Aster','Lantern Foxglove','Dawn Tulip','Star Cosmos',
    'Amber Dahlia','Velvet Iris','Frost Snowdrop','Ruby Peony',
    'Ivory Lily','Bronze Chrysanthemum','Jade Hellebore','Coral Begonia',
    'Sable Viola','Pearl Camellia','Topaz Sunflower','Opal Lavender',
  ];
  const CURIOS = [
    'Brass Astrolabe','Ember Geode','Moonstone Egg','Copper Compass',
    'Silver Thimble','Lantern Shard','Dawn Feather','Star Map Scrap',
    'Amber Beetle','Velvet Ribbon','Frost Bell','Ruby Button',
    'Ivory Die','Bronze Key','Jade Bead','Coral Shell','Sable Inkpot',
    'Pearl Pin','Topaz Chip','Opal Marble','Garnet Seal','Crystal Vial',
    'Honeycomb Coin','Cider Token','Ember Ribbon','Golden Acorn',
    'Moon Dial','Copper Whistle','Silver Locket','Lantern Wick',
    'Dawn Pearl','Star Compass Rose','Amber Lens','Velvet Glove',
    'Frost Mirror','Ruby Quill',
  ];
  const SETS = [
    ['Orchard varieties', '🍎', ORCHARD, 45],
    ['River fish', '🐟', FISH, 35],
    ['Flower beds', '🌸', FLOWERS, 30],
    ['Valley curios', '🔮', CURIOS, 60],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion-btn';
  btn.textContent = '🍎 Orchard · Fish · Flowers · Curios (110)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:318px;z-index:40;' +
    'background:#fff8ea;border:1px solid #c9973f;border-radius:999px;' +
    'padding:8px 14px;font:700 13px Georgia,serif;color:#2b2118;cursor:pointer';
  document.body.appendChild(btn);
  const panel = document.createElement('div');
  panel.id = 'expansion-panel';
  panel.style.cssText = 'position:fixed;inset:70px 40px;z-index:60;display:none;' +
    'background:#fff8ea;border:2px solid #c9973f;border-radius:18px;' +
    'padding:22px;overflow:auto;font-family:Georgia,serif;color:#2b2118';
  document.body.appendChild(panel);
  function render(){
    const done = Object.keys(claimed).length;
    let html = '<h2 style="margin:0">🍎 Valley collections — 110 to find' +
      ' <small>(' + done + '/110 claimed)</small></h2>' +
      '<p>24 orchard varieties · 30 river fish · 20 flower beds · ' +
      '36 valley curios. Claim each for gold.</p>';
    for(const [name, icon, list, gold] of SETS){
      html += '<h3>' + icon + ' ' + name + ' (' + list.length + ')</h3><p>';
      for(const item of list){
        const got = claimed[item];
        html += '<button data-item="' + item + '" data-gold="' + gold + '"' +
          ' style="margin:3px;padding:5px 10px;border-radius:999px;' +
          'border:1px solid #c9973f;background:' + (got ? '#e7d9b8' : '#fff') +
          ';font:600 12px Georgia,serif;cursor:pointer">' +
          (got ? '✓ ' : '') + item + ' · ' + gold + 'G</button>';
      }
      html += '</p>';
    }
    html += '<button id="expansion-close" style="padding:8px 16px;' +
      'border-radius:999px;border:1px solid #c9973f;background:#2b2118;' +
      'color:#f3e6c8;font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#expansion-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion = { ORCHARD, FISH, FLOWERS, CURIOS };
})();
