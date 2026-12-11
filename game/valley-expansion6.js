// Emberbrook valley expansion VI (build session, authored).
// 40 valley birds, 30 mushrooms, 30 gemstones.
// Total named claimable collections across I-VI: 600.
(function valleyExpansion6(){
  const BIRDS = [
    'Ember Robin','Golden Oriole','Moon Owl','Copper Pheasant',
    'Silver Heron','Lantern Firefly Bird','Dawn Lark','Starling of Emberbrook',
    'Amber Kestrel','Velvet Nightingale','Frost Snow Bunting','Ruby Cardinal',
    'Ivory Egret','Bronze Cuckoo','Jade Kingfisher','Coral Flamingo',
    'Sable Raven','Pearl Dove','Topaz Goldfinch','Opal Peacock',
    'Garnet Tanager','Crystal Hummingbird','Honey Buzzard','Cider Waxwing',
    'Ember Swallow','Golden Eagle','Moon Barn Owl','Copper Partridge',
    'Silver Gull','Lantern Swift','Dawn Blackbird','Star Crossbill',
    'Amber Hoopoe','Velvet Wren','Frost Ptarmigan','Ruby Bullfinch',
    'Ivory Stork','Bronze Falcon','Jade Bee-eater','Coral Ibis',
  ];
  const MUSHROOMS = [
    'Ember Chanterelle','Golden Bolete','Moon Morel','Copper Russula',
    'Silver Oyster Mushroom','Lantern Jack-o-Lantern Fungus','Dawn Enoki',
    'Star Puffball','Amber Shiitake','Velvet Velvet Foot','Frost Hedgehog Mushroom',
    'Ruby Fly Agaric','Ivory Button Mushroom','Bronze Porcini','Jade Maitake',
    'Coral Fungus','Sable Truffle','Pearl Lion Mane','Topaz Chicken of the Woods',
    'Opal Turkey Tail','Garnet Reishi','Crystal Jelly Fungus','Honey Mushroom',
    'Cider Cap Mushroom','Ember Ink Cap','Golden Waxcap','Moon Glow Mushroom',
    'Copper Birch Bolete','Silver Birch Polypore','Lantern Shaggy Mane',
  ];
  const GEMS = [
    'Ember Ruby','Golden Topaz','Moon Opal','Copper Turquoise',
    'Silver Moonstone','Lantern Amber','Dawn Citrine','Star Sapphire',
    'Amber Agate','Velvet Amethyst','Frost Aquamarine','Ruby Garnet',
    'Ivory Pearl','Bronze Tiger Eye','Jade Jadeite','Coral Coral Stone',
    'Sable Onyx','Pearl Mother of Pearl','Topaz Imperial Topaz',
    'Opal Fire Opal','Garnet Rhodolite','Crystal Quartz','Honey Calcite',
    'Cider Carnelian','Ember Sunstone','Golden Beryl','Moon Labradorite',
    'Copper Malachite','Silver Hematite','Lantern Fluorite',
  ];
  const SETS = [
    ['Valley birds', '🐦', BIRDS, 45],
    ['Mushrooms', '🍄', MUSHROOMS, 40],
    ['Gemstones', '💎', GEMS, 80],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion6') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion6-btn';
  btn.textContent = '🐦 Birds · Mushrooms · Gems (100)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:538px;z-index:40;' +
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
    let html = '<h2 style="margin:0">🐦 Valley collections VI — 100 more' +
      ' <small>(' + done + '/100 claimed, 600 total)</small></h2>' +
      '<p>40 valley birds · 30 mushrooms · 30 gemstones.</p>';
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
    html += '<button id="exp6-close" style="padding:8px 16px;border-radius:999px;' +
      'border:1px solid #c9973f;background:#2b2118;color:#f3e6c8;' +
      'font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#exp6-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion6', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion6 = { BIRDS, MUSHROOMS, GEMS };
})();
