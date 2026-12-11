// Emberbrook valley expansion IV (build session, authored).
// 40 baked goods, 30 valley honeys, 30 woven textiles.
// Total named claimable collections across I-IV: 400.
(function valleyExpansion4(){
  const BAKED = [
    'Ember Sourdough','Golden Brioche','Moon Milk Bread','Copper Rye Loaf',
    'Silver Soda Bread','Lantern Festival Bun','Dawn Croissant',
    'Star Anise Biscuit','Amber Honey Cake','Velvet Sponge',
    'Frost Gingerbread','Ruby Jam Tart','Ivory Meringue','Bronze Fruit Loaf',
    'Jade Matcha Roll','Coral Berry Galette','Sable Chocolate Babka',
    'Pearl Coconut Macaroon','Topaz Lemon Drizzle','Opal Angel Cake',
    'Garnet Cherry Pie','Crystal Sugar Cookie','Honey Oat Bar',
    'Cider Donut','Ember Pumpkin Bread','Golden Cornbread','Moon Cheese Scone',
    'Copper Cinnamon Roll','Silver Shortbread','Lantern Mooncake',
    'Dawn Blueberry Muffin','Star Shortcake','Amber Pecan Pie',
    'Velvet Red Velvet Slice','Frost Snowball Cookie','Ruby Raspberry Danish',
    'Ivory Almond Croissant','Bronze Walnut Brownie','Jade Pistachio Baklava',
    'Coral Peach Cobbler',
  ];
  const HONEYS = [
    'Ember Wildflower Honey','Golden Acacia Honey','Moon Clover Honey',
    'Copper Chestnut Honey','Silver Linden Honey','Lantern Orange Blossom Honey',
    'Dawn Heather Honey','Star Buckwheat Honey','Amber Manuka Honey',
    'Velvet Tupelo Honey','Frost Fireweed Honey','Ruby Sourwood Honey',
    'Ivory Alfalfa Honey','Bronze Mesquite Honey','Jade Eucalyptus Honey',
    'Coral Gallberry Honey','Sable Pine Honeydew','Pearl Sage Honey',
    'Topaz Thyme Honey','Opal Lavender Honey','Garnet Rosemary Honey',
    'Crystal Clear Honey','Honeycomb Chunk Honey','Cider Blossom Honey',
    'Ember Forest Honey','Golden Meadow Honey','Moon Night Honey',
    'Copper Autumn Honey','Silver Spring Honey','Lantern Festival Honey',
  ];
  const TEXTILES = [
    'Ember Wool Blanket','Golden Linen Cloth','Moon Silk Scarf',
    'Copper Dyed Yarn','Silver Thread Tapestry','Lantern Festival Banner',
    'Dawn Cotton Quilt','Star Patchwork','Amber Felt Hat','Velvet Ribbon Sash',
    'Frost Knit Mittens','Ruby Woven Shawl','Ivory Lace Doily',
    'Bronze Burlap Sack','Jade Dyed Apron','Coral Gingham Dress',
    'Sable Wool Coat','Pearl Embroidered Napkin','Topaz Table Runner',
    'Opal Curtain Panel','Garnet Velvet Cushion','Crystal Beaded Bag',
    'Honeycomb Knit Sweater','Cider Plaid Blanket','Ember Hearth Rug',
    'Golden Harvest Apron','Moon Night Quilt','Copper Terrace Tapestry',
    'Silver Mist Shawl','Lantern Night Banner',
  ];
  const SETS = [
    ['Baked goods', '🍞', BAKED, 45],
    ['Valley honeys', '🍯', HONEYS, 50],
    ['Woven textiles', '🧶', TEXTILES, 55],
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-expansion4') || '{}');
  const btn = document.createElement('button');
  btn.id = 'expansion4-btn';
  btn.textContent = '🍞 Baked · Honey · Textiles (100)';
  btn.style.cssText = 'position:fixed;right:18px;bottom:450px;z-index:40;' +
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
    let html = '<h2 style="margin:0">🍞 Valley collections IV — 100 more' +
      ' <small>(' + done + '/100 claimed, 400 total)</small></h2>' +
      '<p>40 baked goods · 30 valley honeys · 30 woven textiles.</p>';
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
    html += '<button id="exp4-close" style="padding:8px 16px;border-radius:999px;' +
      'border:1px solid #c9973f;background:#2b2118;color:#f3e6c8;' +
      'font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#exp4-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        if(claimed[b.dataset.item]) return;
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-expansion4', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberExpansion4 = { BAKED, HONEYS, TEXTILES };
})();
