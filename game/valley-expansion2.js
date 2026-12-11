// Emberbrook valley expansion II (build session, authored).
// Three more named collection systems: 40 herbs & spices,
// 32 valley cheeses, 28 festival lanterns. Together with
// expansion I the valley holds 210 claimable collection
// entries, every one named and real in the panel.
(function valleyExpansion2(){
  const HERBS = [
    'Ember Sage','Golden Thyme','Moon Mint','Copper Basil','Silver Dill',
    'Lantern Chive','Dawn Parsley','Star Anise','Amber Fennel',
    'Velvet Tarragon','Frost Cilantro','Ruby Paprika','Ivory Garlic',
    'Bronze Cumin','Jade Coriander','Coral Oregano','Sable Rosemary',
    'Pearl Bay','Topaz Turmeric','Opal Cardamom','Garnet Clove',
    'Crystal Salt','Honey Lavender','Cider Mustard','Ember Pepper',
    'Golden Nutmeg','Moon Vanilla','Copper Ginger','Silver Lemongrass',
    'Lantern Kaffir','Dawn Sorrel','Star Borage','Amber Hyssop',
    'Velvet Marjoram','Frost Lovage','Ruby Sumac','Ivory Fenugreek',
    'Bronze Caraway','Jade Shiso','Coral Perilla',
  ];
  const CHEESES = [
    'Ember Cheddar','Golden Gouda','Moon Brie','Copper Edam',
    'Silver Camembert','Lantern Raclette','Dawn Mozzarella','Star Feta',
    'Amber Gruyere','Velvet Taleggio','Frost Roquefort','Ruby Red Leicester',
    'Ivory Wensleydale','Bronze Manchego','Jade Pecorino','Coral Halloumi',
    'Sable Comte','Pearl Burrata','Topaz Jarlsberg','Opal Fontina',
    'Garnet Mimolette','Crystal Parmesan','Honey Goat Cheese',
    'Cider Washed Rind','Ember Smoked','Golden Alpine','Moon Blue',
    'Copper Double Gloucester','Silver Ash Rind','Lantern Cave Aged',
    'Dawn Fresh Curd','Star Herb Crusted',
  ];
  const LANTERNS = [
    'Ember Lantern','Golden Hour Lantern','Moonrise Lantern',
    'Copper River Lantern','Silver Mist Lantern','Lantern Night Lantern',
    'Dawn Chorus Lantern','Starfall Lantern','Amber Harvest Lantern',
    'Velvet Dusk Lantern','Frost Fair Lantern','Ruby Festival Lantern',
    'Ivory Snow Lantern','Bronze Bell Lantern','Jade Garden Lantern',
    'Coral Market Lantern','Sable Night Lantern','Pearl Tide Lantern',
    'Topaz Sun Lantern','Opal Rain Lantern','Garnet Wine Lantern',
    'Crystal Ice Lantern','Honey Bee Lantern','Cider Press Lantern',
    'Ember Brook Lantern','Golden Windmill Lantern','Moon Aqueduct Lantern',
    'Copper Terrace Lantern',
  ];
  const SETS = [
    ['Herbs & spices', '🌿', HERBS, 25],
    ['Valley cheeses', '🧀', CHEESES, 55],
    ['Festival lanterns', '🏮', LANTERNS, 70],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion2') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion2-btn';
  btn.textContent = '🌿 Herbs · Cheese · Lanterns (100)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:362px;z-index:40;' +
    'background:#fff8ea;border:1px solid #c9973f;border-radius:999px;' +
    'padding:8px 14px;font:700 13px Georgia,serif;color:#2b2118;cursor:pointer';
  document.body.appendChild(btn);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;inset:70px 40px;z-index:60;display:none;' +
    'background:#fff8ea;border:2px solid #c9973f;border-radius:18px;' +
    'padding:22px;overflow:auto;font-family:Georgia,serif;color:#2b2118';
  document.body.appendChild(panel);
  function render(){
    const done = Object.keys(claimed).length;
    let html = '<h2 style="margin:0">🌿 Valley collections II — 100 more' +
      ' <small>(' + done + '/100 claimed, 210 total)</small></h2>' +
      '<p>40 herbs & spices · 32 valley cheeses · 28 festival lanterns.</p>';
    for(const [name, icon, list, gold] of SETS){
      html += '<h3>' + icon + ' ' + name + ' (' + list.length + ')</h3><p>';
      for(const item of list){
        const got = claimed[item];
        html += '<button data-item="' + item + '"' +
          ' style="margin:3px;padding:5px 10px;border-radius:999px;' +
          'border:1px solid #c9973f;background:' + (got ? '#e7d9b8' : '#fff') +
          ';font:600 12px Georgia,serif;cursor:pointer">' +
          (got ? '✓ ' : '') + item + ' · ' + gold + 'G</button>';
      }
      html += '</p>';
    }
    html += '<button id="exp2-close" style="padding:8px 16px;border-radius:999px;' +
      'border:1px solid #c9973f;background:#2b2118;color:#f3e6c8;' +
      'font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#exp2-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion2', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion2 = { HERBS, CHEESES, LANTERNS };
})();
