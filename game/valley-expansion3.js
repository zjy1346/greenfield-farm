// Emberbrook valley expansion III (build session, authored).
// 36 preserves & jams, 24 valley teas, 30 heirloom seeds.
// With expansions I and II the valley holds 300 named,
// claimable collection entries.
(function valleyExpansion3(){
  const JAMS = [
    'Ember Apple Jam','Golden Pear Jam','Moon Plum Jam','Copper Peach Jam',
    'Silver Fig Jam','Lantern Persimmon Jam','Dawn Apricot Jam',
    'Star Quince Jam','Amber Medlar Jam','Velvet Cherry Jam',
    'Frost Grape Jam','Ruby Pomegranate Jam','Ivory Mulberry Jam',
    'Bronze Walnut Butter','Jade Olive Paste','Coral Guava Jam',
    'Sable Date Spread','Pearl Lychee Jam','Topaz Mango Jam',
    'Opal Papaya Jam','Garnet Orange Marmalade','Crystal Grape Jelly',
    'Honey Fig Jam','Cider Apple Butter','Ember Berry Jam',
    'Golden Marmalade','Moon Blackberry Jam','Copper Raspberry Jam',
    'Silver Elderflower Jelly','Lantern Rosehip Jam','Dawn Strawberry Jam',
    'Star Blueberry Jam','Amber Huckleberry Jam','Velvet Damson Jam',
    'Frost Cranberry Jam','Ruby Lingonberry Jam',
  ];
  const TEAS = [
    'Ember Breakfast Tea','Golden Hour Tea','Moon Mint Tea',
    'Copper Rooibos','Silver Needle Tea','Lantern Jasmine Tea',
    'Dawn Earl Grey','Star Anise Tea','Amber Chamomile','Velvet Oolong',
    'Frost Peppermint Tea','Ruby Hibiscus Tea','Ivory White Tea',
    'Bronze Pu-erh','Jade Sencha','Coral Rose Tea','Sable Lapsang',
    'Pearl Jasmine Pearls','Topaz Turmeric Tea','Opal Butterfly Pea Tea',
    'Garnet Berry Tea','Crystal Lemongrass Tea','Honey Lavender Tea',
    'Cider Spice Tea',
  ];
  const SEEDS = [
    'Ember Heirloom Tomato Seed','Golden Pumpkin Seed','Moon Melon Seed',
    'Copper Carrot Seed','Silver Turnip Seed','Lantern Pepper Seed',
    'Dawn Radish Seed','Star Squash Seed','Amber Onion Seed',
    'Velvet Beet Seed','Frost Kale Seed','Ruby Chard Seed',
    'Ivory Parsnip Seed','Bronze Leek Seed','Jade Cucumber Seed',
    'Coral Eggplant Seed','Sable Bean Seed','Pearl Pea Seed',
    'Topaz Corn Seed','Opal Lettuce Seed','Garnet Cabbage Seed',
    'Crystal Celery Seed','Honey Sweet Potato Seed','Cider Apple Seed',
    'Ember Wheat Seed','Golden Barley Seed','Moon Oat Seed',
    'Copper Rye Seed','Silver Millet Seed','Lantern Quinoa Seed',
  ];
  const SETS = [
    ['Preserves & jams', '🫙', JAMS, 40],
    ['Valley teas', '🍵', TEAS, 30],
    ['Heirloom seeds', '🌱', SEEDS, 35],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion3') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion3-btn';
  btn.textContent = '🫙 Jams · Teas · Seeds (90)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:406px;z-index:40;' +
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
    let html = '<h2 style="margin:0">🫙 Valley collections III — 90 more' +
      ' <small>(' + done + '/90 claimed, 300 total)</small></h2>' +
      '<p>36 preserves & jams · 24 valley teas · 30 heirloom seeds.</p>';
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
    html += '<button id="exp3-close" style="padding:8px 16px;border-radius:999px;' +
      'border:1px solid #c9973f;background:#2b2118;color:#f3e6c8;' +
      'font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#exp3-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion3', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion3 = { JAMS, TEAS, SEEDS };
})();
