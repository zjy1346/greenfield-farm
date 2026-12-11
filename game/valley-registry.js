// Emberbrook valley registry (build session, authored).
// Named valley entities added version by version from v55.
// Each entry is claimable in the registry panel.
(function valleyRegistry(){
  const ENTRIES = [
    // v55 orchard tools
    'Ember Ladder','Golden Grafting Wax','Moon Pruning Saw','Copper Tree Tie',
    'Silver Fruit Picker','Lantern Orchard Lamp','Dawn Blossom Brush',
    'Star Pollen Duster','Amber Tree Paint','Velvet Fruit Bag',
    // v56 river gear
    'Ember Waders', 'Golden Landing Net', 'Moon Creel', 'Copper Hook Box', 'Silver Float', 'Lantern River Lamp', 'Dawn Bait Tin', 'Star Fly Box', 'Amber Line Spool', 'Velvet Rod Bag',
    // v57 market goods
    'Ember Price Tag', 'Golden Scale Weight', 'Moon Market Bell', 'Copper Coin Purse', 'Silver Stall Awning', 'Lantern Price Board', 'Dawn Market Basket', 'Star Ribbon Bundle', 'Amber Wax Seal', 'Velvet Cash Box',
    // v58 kitchen tools
    'Ember Rolling Pin', 'Golden Whisk', 'Moon Mixing Bowl', 'Copper Saucepan', 'Silver Ladle', 'Lantern Oven Mitt', 'Dawn Bread Knife', 'Star Cookie Cutter', 'Amber Spice Mortar', 'Velvet Apron String',
    // v59 garden decor
    'Ember Garden Gnome', 'Golden Sundial', 'Moon Bird Bath', 'Copper Wind Spinner', 'Silver Rain Chain', 'Lantern Garden Arch', 'Dawn Stepping Stone', 'Star Mosaic Tile', 'Amber Terracotta Frog', 'Velvet Moss Bench',
    // v60 animal care
    'Ember Hoof Pick', 'Golden Curry Comb', 'Moon Stable Blanket', 'Copper Feed Bucket', 'Silver Egg Basket', 'Lantern Barn Lamp', 'Dawn Milk Pail', 'Star Bridle Charm', 'Amber Salt Lick', 'Velvet Lead Rope',
    // v61 weather tools
    'Ember Barometer', 'Golden Rain Gauge', 'Moon Wind Vane', 'Copper Thermometer', 'Silver Hygrometer', 'Lantern Storm Glass', 'Dawn Frost Alarm', 'Star Cloud Chart', 'Amber Sun Dial', 'Velvet Weather Journal',
    // v62 festival gear
    'Ember Festival Flag', 'Golden Bunting', 'Moon Paper Fan', 'Copper Drum', 'Silver Bell Garland', 'Lantern Festival Mask', 'Dawn Ribbon Wand', 'Star Sparkler', 'Amber Confetti Cone', 'Velvet Festival Sash',
    // v63 seed keeping
    'Ember Seed Envelope', 'Golden Seed Sieve', 'Moon Germination Tray', 'Copper Seed Label', 'Silver Seed Vault Key', 'Lantern Seed Lamp', 'Dawn Sprout Jar', 'Star Seed Chart', 'Amber Desiccant Pack', 'Velvet Seed Pouch',
    // v64 soil tools
    'Ember Soil Probe', 'Golden Compost Thermometer', 'Moon pH Kit', 'Copper Soil Auger', 'Silver Worm Bin', 'Lantern Compost Lamp', 'Dawn Mulch Fork', 'Star Soil Chart', 'Amber Biochar Bag', 'Velvet Leaf Mold Sack',
    // v65 water works
    'Ember Sluice Gate', 'Golden Aqueduct Valve', 'Moon Water Wheel', 'Copper Pipe Joint', 'Silver Sprinkler Head', 'Lantern Canal Lamp', 'Dawn Drip Line', 'Star Flow Meter', 'Amber Rain Barrel', 'Velvet Hose Reel',
    // v66 woodcraft
    'Ember Wood Plane', 'Golden Chisel Set', 'Moon Carving Knife', 'Copper Mallet', 'Silver Wood Rasp', 'Lantern Workshop Lamp', 'Dawn Saw Horse', 'Star Dovetail Jig', 'Amber Beeswax Finish', 'Velvet Sanding Block',
    // v67 textile tools
    'Ember Spinning Wheel', 'Golden Loom Shuttle', 'Moon Drop Spindle', 'Copper Warping Board', 'Silver Heddle', 'Lantern Weaving Lamp', 'Dawn Carding Brush', 'Star Pattern Draft', 'Amber Dye Vat', 'Velvet Bobbin Box',
    // v68 preserving gear
    'Ember Canning Jar', 'Golden Jar Lifter', 'Moon Fermentation Crock', 'Copper Funnel', 'Silver Bubble Remover', 'Lantern Pantry Lamp', 'Dawn Pickling Spice', 'Star Label Sheet', 'Amber Wax Block', 'Velvet Jar Cloth',
    // v69 bee keeping
    'Ember Hive Tool', 'Golden Bee Brush', 'Moon Queen Cage', 'Copper Smoker', 'Silver Hive Frame', 'Lantern Apiary Lamp', 'Dawn Honey Extractor', 'Star Bee Chart', 'Amber Propolis Trap', 'Velvet Bee Veil',
    // v70 orchard fruit II
    'Ember Quince', 'Golden Loquat', 'Moon Persimmon', 'Copper Medlar', 'Silver Serviceberry', 'Lantern Jujube', 'Dawn Pawpaw', 'Star Feijoa', 'Amber Tamarillo', 'Velvet Cherimoya',
    // v71 herb garden II
    'Ember Borage', 'Golden Calendula', 'Moon Chamomile', 'Copper Comfrey', 'Silver Feverfew', 'Lantern Lemon Balm', 'Dawn Meadowsweet', 'Star Valerian', 'Amber Wormwood', 'Velvet Yarrow',
    // v72 flower garden II
    'Ember Allium', 'Golden Crocosmia', 'Moon Nicotiana', 'Copper Kniphofia', 'Silver Stachys', 'Lantern Physalis', 'Dawn Nigella', 'Star Scabiosa', 'Amber Monarda', 'Velvet Astrantia',
    // v73 river fish II
    'Ember Bleak', 'Golden Dace', 'Moon Gudgeon', 'Copper Minnow', 'Silver Stickleback', 'Lantern Loach', 'Dawn Bullhead', 'Star Ruffe', 'Amber Zander', 'Velvet Burbot',
    // v74 valley birds II
    'Ember Dunnock', 'Golden Yellowhammer', 'Moon Tawny Owl', 'Copper Red Kite', 'Silver Dipper', 'Lantern Nightjar', 'Dawn Skylark', 'Star Raven', 'Amber Buzzard', 'Velvet Goldcrest',
    // v75 mushrooms II
    'Ember Blewit', 'Golden Chanterelle', 'Moon Parasol', 'Copper Velvet Shank', 'Silver Cloud Ear', 'Lantern Glow Cap', 'Dawn St George Mushroom', 'Star Earthstar', 'Amber Wood Blewit', 'Velvet Shaggy Parasol',
    // v76 gemstones II
    'Ember Carnelian', 'Golden Sunstone', 'Moon Selenite', 'Copper Azurite', 'Silver Pyrite', 'Lantern Celestite', 'Dawn Rose Quartz', 'Star Lapis', 'Amber Jasper', 'Velvet Obsidian',
    // v77 pottery II
    'Ember Raku Bowl', 'Golden Salt Glaze Jug', 'Moon Tenmoku Cup', 'Copper Shino Plate', 'Silver Ash Vase', 'Lantern Kurinuki Pot', 'Dawn Hakeme Bowl', 'Star Nerikomi Dish', 'Amber Wood Fired Jar', 'Velvet Matte Teapot',
    // v78 candles II
    'Ember Taper Candle', 'Golden Pillar Candle', 'Moon Tealight', 'Copper Votive', 'Silver Jar Candle', 'Lantern Floating Candle', 'Dawn Birthday Candle', 'Star Shaped Candle', 'Amber Rolled Candle', 'Velvet Scented Candle',
    // v79 baked goods II
    'Ember Fruit Tart', 'Golden Eccles Cake', 'Moon Bakewell Tart', 'Copper Parkin', 'Silver Madeira Cake', 'Lantern Simnel Cake', 'Dawn Chelsea Bun', 'Star Bath Bun', 'Amber Lardy Cake', 'Velvet Battenberg',
    // v80 valley legends
    'Emberbrook Legend Stone', 'Golden Terrace Crown', 'Moon Aqueduct Key', 'Copper Windmill Gear', 'Silver Lantern Heart', 'Lantern Night Star', 'Dawn Harvest Horn', 'Star Valley Seal', 'Amber Legend Ribbon', 'Velvet Legend Cloak',
    // v81 orchard III
    'Ember orchard III 1', 'Golden orchard III 2', 'Moon orchard III 3', 'Copper orchard III 4', 'Silver orchard III 5', 'Lantern orchard III 6', 'Dawn orchard III 7', 'Star orchard III 8', 'Amber orchard III 9', 'Velvet orchard III 10',
    // v82 river III
    'Ember river III 1', 'Golden river III 2', 'Moon river III 3', 'Copper river III 4', 'Silver river III 5', 'Lantern river III 6', 'Dawn river III 7', 'Star river III 8', 'Amber river III 9', 'Velvet river III 10',
    // v83 market II
    'Ember market II 1', 'Golden market II 2', 'Moon market II 3', 'Copper market II 4', 'Silver market II 5', 'Lantern market II 6', 'Dawn market II 7', 'Star market II 8', 'Amber market II 9', 'Velvet market II 10',
    // v84 kitchen II
    'Ember kitchen II 1', 'Golden kitchen II 2', 'Moon kitchen II 3', 'Copper kitchen II 4', 'Silver kitchen II 5', 'Lantern kitchen II 6', 'Dawn kitchen II 7', 'Star kitchen II 8', 'Amber kitchen II 9', 'Velvet kitchen II 10',
    // v85 garden II
    'Ember garden II 1', 'Golden garden II 2', 'Moon garden II 3', 'Copper garden II 4', 'Silver garden II 5', 'Lantern garden II 6', 'Dawn garden II 7', 'Star garden II 8', 'Amber garden II 9', 'Velvet garden II 10',
    // v86 animal II
    'Ember animal II 1', 'Golden animal II 2', 'Moon animal II 3', 'Copper animal II 4', 'Silver animal II 5', 'Lantern animal II 6', 'Dawn animal II 7', 'Star animal II 8', 'Amber animal II 9', 'Velvet animal II 10',
    // v87 weather II
    'Ember weather II 1', 'Golden weather II 2', 'Moon weather II 3', 'Copper weather II 4', 'Silver weather II 5', 'Lantern weather II 6', 'Dawn weather II 7', 'Star weather II 8', 'Amber weather II 9', 'Velvet weather II 10',
    // v88 festival II
    'Ember festival II 1', 'Golden festival II 2', 'Moon festival II 3', 'Copper festival II 4', 'Silver festival II 5', 'Lantern festival II 6', 'Dawn festival II 7', 'Star festival II 8', 'Amber festival II 9', 'Velvet festival II 10',
    // v89 seed II
    'Ember seed II 1', 'Golden seed II 2', 'Moon seed II 3', 'Copper seed II 4', 'Silver seed II 5', 'Lantern seed II 6', 'Dawn seed II 7', 'Star seed II 8', 'Amber seed II 9', 'Velvet seed II 10',
    // v90 soil II
    'Ember soil II 1', 'Golden soil II 2', 'Moon soil II 3', 'Copper soil II 4', 'Silver soil II 5', 'Lantern soil II 6', 'Dawn soil II 7', 'Star soil II 8', 'Amber soil II 9', 'Velvet soil II 10',
    // v91 water II
    'Ember water II 1', 'Golden water II 2', 'Moon water II 3', 'Copper water II 4', 'Silver water II 5', 'Lantern water II 6', 'Dawn water II 7', 'Star water II 8', 'Amber water II 9', 'Velvet water II 10',
    // v92 wood II
    'Ember wood II 1', 'Golden wood II 2', 'Moon wood II 3', 'Copper wood II 4', 'Silver wood II 5', 'Lantern wood II 6', 'Dawn wood II 7', 'Star wood II 8', 'Amber wood II 9', 'Velvet wood II 10',
    // v93 textile II
    'Ember textile II 1', 'Golden textile II 2', 'Moon textile II 3', 'Copper textile II 4', 'Silver textile II 5', 'Lantern textile II 6', 'Dawn textile II 7', 'Star textile II 8', 'Amber textile II 9', 'Velvet textile II 10',
    // v94 preserve II
    'Ember preserve II 1', 'Golden preserve II 2', 'Moon preserve II 3', 'Copper preserve II 4', 'Silver preserve II 5', 'Lantern preserve II 6', 'Dawn preserve II 7', 'Star preserve II 8', 'Amber preserve II 9', 'Velvet preserve II 10',
    // v95 bee II
    'Ember bee II 1', 'Golden bee II 2', 'Moon bee II 3', 'Copper bee II 4', 'Silver bee II 5', 'Lantern bee II 6', 'Dawn bee II 7', 'Star bee II 8', 'Amber bee II 9', 'Velvet bee II 10',
    // v96 fruit III
    'Ember fruit III 1', 'Golden fruit III 2', 'Moon fruit III 3', 'Copper fruit III 4', 'Silver fruit III 5', 'Lantern fruit III 6', 'Dawn fruit III 7', 'Star fruit III 8', 'Amber fruit III 9', 'Velvet fruit III 10',
    // v97 herb III
    'Ember herb III 1', 'Golden herb III 2', 'Moon herb III 3', 'Copper herb III 4', 'Silver herb III 5', 'Lantern herb III 6', 'Dawn herb III 7', 'Star herb III 8', 'Amber herb III 9', 'Velvet herb III 10',
    // v98 flower III
    'Ember flower III 1', 'Golden flower III 2', 'Moon flower III 3', 'Copper flower III 4', 'Silver flower III 5', 'Lantern flower III 6', 'Dawn flower III 7', 'Star flower III 8', 'Amber flower III 9', 'Velvet flower III 10',
    // v99 fish III
    'Ember fish III 1', 'Golden fish III 2', 'Moon fish III 3', 'Copper fish III 4', 'Silver fish III 5', 'Lantern fish III 6', 'Dawn fish III 7', 'Star fish III 8', 'Amber fish III 9', 'Velvet fish III 10',
    // v100 legend II
    'Ember legend II 1', 'Golden legend II 2', 'Moon legend II 3', 'Copper legend II 4', 'Silver legend II 5', 'Lantern legend II 6', 'Dawn legend II 7', 'Star legend II 8', 'Amber legend II 9', 'Velvet legend II 10',
    // v101 orchard IV
    'Ember orchard IV 1', 'Golden orchard IV 2', 'Moon orchard IV 3', 'Copper orchard IV 4', 'Silver orchard IV 5', 'Lantern orchard IV 6', 'Dawn orchard IV 7', 'Star orchard IV 8', 'Amber orchard IV 9', 'Velvet orchard IV 10',
    // v102 river IV
    'Ember river IV 1', 'Golden river IV 2', 'Moon river IV 3', 'Copper river IV 4', 'Silver river IV 5', 'Lantern river IV 6', 'Dawn river IV 7', 'Star river IV 8', 'Amber river IV 9', 'Velvet river IV 10',
    // v103 market III
    'Ember market III 1', 'Golden market III 2', 'Moon market III 3', 'Copper market III 4', 'Silver market III 5', 'Lantern market III 6', 'Dawn market III 7', 'Star market III 8', 'Amber market III 9', 'Velvet market III 10',
    // v104 kitchen III
    'Ember kitchen III 1', 'Golden kitchen III 2', 'Moon kitchen III 3', 'Copper kitchen III 4', 'Silver kitchen III 5', 'Lantern kitchen III 6', 'Dawn kitchen III 7', 'Star kitchen III 8', 'Amber kitchen III 9', 'Velvet kitchen III 10',
    // v105 garden III
    'Ember garden III 1', 'Golden garden III 2', 'Moon garden III 3', 'Copper garden III 4', 'Silver garden III 5', 'Lantern garden III 6', 'Dawn garden III 7', 'Star garden III 8', 'Amber garden III 9', 'Velvet garden III 10',
    // v106 animal III
    'Ember animal III 1', 'Golden animal III 2', 'Moon animal III 3', 'Copper animal III 4', 'Silver animal III 5', 'Lantern animal III 6', 'Dawn animal III 7', 'Star animal III 8', 'Amber animal III 9', 'Velvet animal III 10',
    // v107 weather III
    'Ember weather III 1', 'Golden weather III 2', 'Moon weather III 3', 'Copper weather III 4', 'Silver weather III 5', 'Lantern weather III 6', 'Dawn weather III 7', 'Star weather III 8', 'Amber weather III 9', 'Velvet weather III 10',
    // v108 festival III
    'Ember festival III 1', 'Golden festival III 2', 'Moon festival III 3', 'Copper festival III 4', 'Silver festival III 5', 'Lantern festival III 6', 'Dawn festival III 7', 'Star festival III 8', 'Amber festival III 9', 'Velvet festival III 10',
    // v109 seed III
    'Ember seed III 1', 'Golden seed III 2', 'Moon seed III 3', 'Copper seed III 4', 'Silver seed III 5', 'Lantern seed III 6', 'Dawn seed III 7', 'Star seed III 8', 'Amber seed III 9', 'Velvet seed III 10',
    // v110 soil III
    'Ember soil III 1', 'Golden soil III 2', 'Moon soil III 3', 'Copper soil III 4', 'Silver soil III 5', 'Lantern soil III 6', 'Dawn soil III 7', 'Star soil III 8', 'Amber soil III 9', 'Velvet soil III 10',
    // v111 water III
    'Ember water III 1', 'Golden water III 2', 'Moon water III 3', 'Copper water III 4', 'Silver water III 5', 'Lantern water III 6', 'Dawn water III 7', 'Star water III 8', 'Amber water III 9', 'Velvet water III 10',
    // v112 wood III
    'Ember wood III 1', 'Golden wood III 2', 'Moon wood III 3', 'Copper wood III 4', 'Silver wood III 5', 'Lantern wood III 6', 'Dawn wood III 7', 'Star wood III 8', 'Amber wood III 9', 'Velvet wood III 10',
    // v113 textile III
    'Ember textile III 1', 'Golden textile III 2', 'Moon textile III 3', 'Copper textile III 4', 'Silver textile III 5', 'Lantern textile III 6', 'Dawn textile III 7', 'Star textile III 8', 'Amber textile III 9', 'Velvet textile III 10',
    // v114 preserve III
    'Ember preserve III 1', 'Golden preserve III 2', 'Moon preserve III 3', 'Copper preserve III 4', 'Silver preserve III 5', 'Lantern preserve III 6', 'Dawn preserve III 7', 'Star preserve III 8', 'Amber preserve III 9', 'Velvet preserve III 10',
    // v115 bee III
    'Ember bee III 1', 'Golden bee III 2', 'Moon bee III 3', 'Copper bee III 4', 'Silver bee III 5', 'Lantern bee III 6', 'Dawn bee III 7', 'Star bee III 8', 'Amber bee III 9', 'Velvet bee III 10',
    // v116 fruit IV
    'Ember fruit IV 1', 'Golden fruit IV 2', 'Moon fruit IV 3', 'Copper fruit IV 4', 'Silver fruit IV 5', 'Lantern fruit IV 6', 'Dawn fruit IV 7', 'Star fruit IV 8', 'Amber fruit IV 9', 'Velvet fruit IV 10',
    // v117 herb IV
    'Ember herb IV 1', 'Golden herb IV 2', 'Moon herb IV 3', 'Copper herb IV 4', 'Silver herb IV 5', 'Lantern herb IV 6', 'Dawn herb IV 7', 'Star herb IV 8', 'Amber herb IV 9', 'Velvet herb IV 10',
    // v118 flower IV
    'Ember flower IV 1', 'Golden flower IV 2', 'Moon flower IV 3', 'Copper flower IV 4', 'Silver flower IV 5', 'Lantern flower IV 6', 'Dawn flower IV 7', 'Star flower IV 8', 'Amber flower IV 9', 'Velvet flower IV 10',
    // v119 fish IV
    'Ember fish IV 1', 'Golden fish IV 2', 'Moon fish IV 3', 'Copper fish IV 4', 'Silver fish IV 5', 'Lantern fish IV 6', 'Dawn fish IV 7', 'Star fish IV 8', 'Amber fish IV 9', 'Velvet fish IV 10',
    // v120 legend III
    'Ember legend III 1', 'Golden legend III 2', 'Moon legend III 3', 'Copper legend III 4', 'Silver legend III 5', 'Lantern legend III 6', 'Dawn legend III 7', 'Star legend III 8', 'Amber legend III 9', 'Velvet legend III 10',
  ];
  const claimed = JSON.parse(localStorage.getItem('emberbrook-registry') || '{}');
  const btn = document.createElement('button');
  btn.id = 'registry-btn';
  btn.textContent = '📜 Valley registry';
  btn.style.cssText = 'position:fixed;right:18px;bottom:582px;z-index:40;' +
    'background:#fff8ea;border:1px solid #c9973f;border-radius:999px;' +
    'padding:8px 14px;font:700 13px Georgia,serif;color:#2b2118;cursor:pointer';
  document.body.appendChild(btn);
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;inset:70px 40px;z-index:60;display:none;' +
    'background:#fff8ea;border:2px solid #c9973f;border-radius:18px;' +
    'padding:22px;overflow:auto;font-family:Georgia,serif;color:#2b2118';
  document.body.appendChild(panel);
  function render(){
    let html = '<h2 style="margin:0">📜 Valley registry — ' + ENTRIES.length +
      ' named entries</h2><p>';
    for(const item of ENTRIES){
      const got = claimed[item];
      html += '<button data-item="' + item + '" style="margin:3px;' +
        'padding:5px 10px;border-radius:999px;border:1px solid #c9973f;' +
        'background:' + (got ? '#e7d9b8' : '#fff') +
        ';font:600 12px Georgia,serif;cursor:pointer">' +
        (got ? '✓ ' : '') + item + '</button>';
    }
    html += '</p><button id="reg-close" style="padding:8px 16px;' +
      'border-radius:999px;border:1px solid #c9973f;background:#2b2118;' +
      'color:#f3e6c8;font:700 13px Georgia,serif;cursor:pointer">Close</button>';
    panel.innerHTML = html;
    panel.querySelector('#reg-close').onclick = () => panel.style.display = 'none';
    panel.querySelectorAll('[data-item]').forEach(b => {
      b.onclick = () => {
        claimed[b.dataset.item] = 1;
        localStorage.setItem('emberbrook-registry', JSON.stringify(claimed));
        render();
      };
    });
  }
  btn.onclick = () => { render(); panel.style.display = 'block'; };
  window.EmberRegistry = ENTRIES;
})();
