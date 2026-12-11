// Emberbrook valley expansion V (build session, authored).
// 40 pottery pieces, 30 valley candles, 30 craft tools.
// Total named claimable collections across I-V: 500.
(function valleyExpansion5(){
  const POTTERY = [
    'Ember Clay Bowl','Golden Glaze Vase','Moon Porcelain Cup',
    'Copper Raku Pot','Silver Celadon Plate','Lantern Festival Teapot',
    'Dawn Stoneware Mug','Star Speckled Jug','Amber Earthenware Crock',
    'Velvet Matte Planter','Frost Crackle Vase','Ruby Tenmoku Bowl',
    'Ivory Bone China Saucer','Bronze Ash Glaze Jar','Jade Celadon Teacup',
    'Coral Slipware Dish','Sable Black Clay Pot','Pearl Luster Vase',
    'Topaz Honey Glaze Bowl','Opal Iridescent Cup','Garnet Oxblood Vase',
    'Crystal Clear Glaze Plate','Honey Dipper Pot','Cider Stoneware Jug',
    'Ember Hearth Tile','Golden Kintsugi Bowl','Moon Phase Plate Set',
    'Copper Terrace Planter','Silver Mist Vase','Lantern Night Lantern Pot',
    'Dawn Chorus Bird Feeder','Star Map Serving Platter','Amber Harvest Crock',
    'Velvet Dusk Teapot','Frost Fair Ice Bucket','Ruby Festival Platter',
    'Ivory Snow Teacup','Bronze Bell Wind Chime','Jade Garden Fountain',
    'Coral Market Basket Pot',
  ];
  const CANDLES = [
    'Ember Beeswax Candle','Golden Hour Candle','Moonlight Candle',
    'Copper Cedar Candle','Silver Fir Candle','Lantern Night Candle',
    'Dawn Citrus Candle','Star Anise Candle','Amber Vanilla Candle',
    'Velvet Sandalwood Candle','Frost Pine Candle','Ruby Berry Candle',
    'Ivory Jasmine Candle','Bronze Tobacco Candle','Jade Eucalyptus Candle',
    'Coral Rose Candle','Sable Leather Candle','Pearl Coconut Candle',
    'Topaz Honey Candle','Opal Lavender Candle','Garnet Wine Candle',
    'Crystal Rain Candle','Honeycomb Pillar Candle','Cider Spice Candle',
    'Ember Brook Candle','Golden Windmill Candle','Moon Aqueduct Candle',
    'Copper Terrace Candle','Silver Mist Candle','Lantern Festival Candle',
  ];
  const TOOLS = [
    'Ember Hand Fork','Golden Pruning Shears','Moon Phase Dibber',
    'Copper Watering Can','Silver Seed Scoop','Lantern Garden Torch',
    'Dawn Soil Knife','Star Hoe','Amber Harvest Sickle','Velvet Glove Pair',
    'Frost Ice Scraper','Ruby Berry Picker','Ivory Bone Trowel',
    'Bronze Compost Fork','Jade Bamboo Rake','Coral Shell Hoe',
    'Sable Wooden Mallet','Pearl Handle Secateurs','Topaz Grafting Knife',
    'Opal Watering Globe','Garnet Rose Pruner','Crystal Rain Gauge',
    'Honey Bee Smoker','Cider Press Handle','Ember Fire Poker',
    'Golden Grain Flail','Moon Scythe','Copper Terrace Hoe',
    'Silver Mist Sprayer','Lantern Night Lamp',
  ];
  const SETS = [
    ['Pottery pieces', '🏺', POTTERY, 50],
    ['Valley candles', '🕯️', CANDLES, 35],
    ['Craft tools', '🧰', TOOLS, 60],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion5') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion5-btn';
  btn.textContent = '🏺 Pottery · Candles · Tools (100)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:494px;z-index:40;' +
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
    let html = '<h2 style="margin:0">🏺 Valley collections V — 100 more' +
      ' <small>(' + done + '/100 claimed, 500 total)</small></h2>' +
      '<p>40 pottery pieces · 30 valley candles · 30 craft tools.</p>';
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
    html += '<button id="exp5-close" style="padding:8px 16px;border-radius:999px;' +
      'border:1px solid #c9973f;background:#2b2118;color:#f3e6c8;' +
      'font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#exp5-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion5', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion5 = { POTTERY, CANDLES, TOOLS };
})();
