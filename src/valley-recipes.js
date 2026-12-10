// The Valley Cookbook (build session, authored).
// Rosa's recipe cards, copied out fair: every dish the kitchen
// can make, what it wants, and what the valley pays for it.
// Toggle with the Cookbook button or the C key.
(function valleyCookbook(){
  const CARDS = [
    { name:'Strawberry jam', icon:'🍓', needs:'Strawberry ×2',
      sells:'Festival favourite', note:'Skim the foam, keep the shine.' },
    { name:'Garden salsa', icon:'🍅', needs:'Tomato + pepper',
      sells:'Market staple', note:'Chop coarse; the valley likes bite.' },
    { name:'Pumpkin pie', icon:'🥧', needs:'Pumpkin + wheat',
      sells:'Harvest gold', note:'Rosa judges the crust first.' },
    { name:'Frostberry stew', icon:'🫐', needs:'Frostberry + kale',
      sells:'Winter warmer', note:'Simmer low, serve by the fire.' },
    { name:'Omelette', icon:'🍳', needs:'Egg + tomato',
      sells:'Morning money', note:'Fold once, never twice.' },
    { name:'Custard', icon:'🍮', needs:'Egg + milk',
      sells:'Lantern Night', note:'Wobble is a feature, not a flaw.' },
    { name:'Pickles', icon:'🥒', needs:'Forage + herb',
      sells:'Pantry staple', note:'Brine strong enough to float an egg.' },
    { name:'Mushroom risotto', icon:'🍄', needs:'Mushroom + wheat',
      sells:'Autumn supper', note:'Stir like you mean it.' },
    { name:'Honey cake', icon:'🍯', needs:'Honey + wheat',
      sells:'Bee-keeper\u2019s pride', note:'Wren insists on the good honey.' },
    { name:'Apple pie', icon:'🍎', needs:'Apple + wheat',
      sells:'Orchard classic', note:'Lattice, always lattice.' },
    { name:'Fig jam', icon:'🫐', needs:'Fig + honey',
      sells:'Glasshouse gold', note:'Dark, sticky, gone by Friday.' },
    { name:'Quince jelly', icon:'🍐', needs:'Quince + apple',
      sells:'Clear as glass', note:'Strain through cloth, never squeeze.' },
    { name:'Violet syrup', icon:'🪻', needs:'Violet + honey',
      sells:'Spring in a bottle', note:'One spoonful colours a whole jug.' },
    { name:'Grilled okra', icon:'🌿', needs:'Okra + pepper',
      sells:'Summer plate', note:'Char the edges, salt at the end.' },
    { name:'Chive omelette', icon:'🍳', needs:'Chive + egg',
      sells:'Lane breakfast', note:'Marta\u2019s chives, Marta\u2019s rules.' },
    { name:'Sorrel soup', icon:'🥣', needs:'Sorrel + potato',
      sells:'Spring tonic', note:'Sharp enough to wake the terraces.' },
    { name:'Medlar tart', icon:'🍎', needs:'Medlar + wheat',
      sells:'Old orchard', note:'Wait for the bletting; patience pays.' },
    { name:'Juniper stew', icon:'🍲', needs:'Juniper + beet',
      sells:'Winter depth', note:'Three berries, no more. Trust Rosa.' },
    { name:'Cheese board', icon:'🧀', needs:'Cheese + grape',
      sells:'Mayor\u2019s table', note:'Plum calls it valley diplomacy.' },
    { name:'Valley sweater', icon:'🧶', needs:'Wool ×2',
      sells:'Not food, still kitchen', note:'Tam shears, Rosa knits, you sell.' },
    { name:'Alpaca scarf', icon:'🧣', needs:'Wool + cheese',
      sells:'Odd, beloved', note:'Do not ask. It sells. Every winter.' },
    { name:'Terrace salad', icon:'🥗', needs:'Lettuce + cucumber',
      sells:'Summer noon', note:'Dress it at the table, not before.' },
    { name:'Carrot soup', icon:'🥕', needs:'Carrot + herb',
      sells:'Honest bowl', note:'A knob of butter fixes everything.' },
    { name:'Beet tartare', icon:'🍠', needs:'Beet + chive',
      sells:'Fancy lane', note:'Plum pretends he invented it.' },
    { name:'Kale crisps', icon:'🥬', needs:'Kale + salt',
      sells:'Winter snack', note:'Low oven, sharp eye, no mercy.' },
    { name:'Pepper relish', icon:'🫑', needs:'Pepper + vinegar',
      sells:'Market jar', note:'Sweet first, heat second.' },
    { name:'Melon sorbet', icon:'🍈', needs:'Melon + mint',
      sells:'Solstice treat', note:'Freeze shallow, scrape often.' },
    { name:'Grape cordial', icon:'🍇', needs:'Grape + honey',
      sells:'Harvest bottle', note:'Dilute for children, not for Finn.' },
    { name:'Wheat flatbread', icon:'🫓', needs:'Wheat + herb',
      sells:'Daily bread', note:'Blister it on the hot stone.' },
    { name:'Egg noodles', icon:'🍜', needs:'Egg + wheat',
      sells:'Rainy day', note:'Rest the dough; it has feelings.' },
    { name:'Milk pudding', icon:'🥛', needs:'Milk + honey',
      sells:'Nursery classic', note:'Skin on top is the cook\u2019s tax.' },
    { name:'Berry crumble', icon:'🫐', needs:'Berry + wheat',
      sells:'Sunday best', note:'More crumble than fruit. Always.' },
    { name:'Orchard chutney', icon:'🍏', needs:'Apple + onion',
      sells:'Pantry jar', note:'Age it a month if you can wait.' },
    { name:'Herb butter', icon:'🧈', needs:'Milk + herb',
      sells:'Small luxury', note:'Roll it, chill it, slice it thick.' },
    { name:'Truffle mash', icon:'🥔', needs:'Potato + truffle',
      sells:'Pig\u2019s dividend', note:'The pigs found it; you just cook.' },
    { name:'Garlic bread', icon:'🧄', needs:'Garlic + wheat',
      sells:'Lane staple', note:'Wild garlic in spring, bulbs after.' },
    { name:'Shell broth', icon:'🐚', needs:'Shell + herb',
      sells:'Pond-side', note:'Finn\u2019s recipe, Finn\u2019s terms.' },
    { name:'Chestnut roast', icon:'🌰', needs:'Chestnut + honey',
      sells:'Autumn street food', note:'Score each shell or regret it.' },
    { name:'Pear tart', icon:'🍐', needs:'Pear + wheat',
      sells:'Orchard elegance', note:'Fan the slices like a hand of cards.' },
    { name:'Plum jam', icon:'🍑', needs:'Plum + honey',
      sells:'Mayor\u2019s namesake', note:'He buys the first jar every year.' },
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#cook-btn{position:fixed;right:18px;bottom:162px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#cook-btn:hover{background:#ffefc4}',
    '#cook-panel{position:fixed;inset:5vh 6vw;z-index:44;overflow:auto;',
    'background:linear-gradient(165deg,#fdf5e5,#f3e2c0);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:22px 26px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#cook-panel h2{margin:0 0 4px;font-size:30px}',
    '#cook-panel .grid{display:grid;gap:10px;margin-top:14px;',
    'grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}',
    '#cook-panel .card{background:#fff8e3;border:1px solid #c9af85;',
    'border-radius:12px;padding:12px 14px;line-height:1.45}',
    '#cook-panel .card b{font-size:16px}',
    '#cook-panel .card small{display:block;color:#6d5a44;margin:2px 0}',
    '#cook-close{float:right;font:700 15px Georgia,serif;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:7px 15px;cursor:pointer}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'cook-btn';
  button.textContent = '🍳 Cookbook (C)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'cook-panel';
  panel.hidden = true;
  document.body.appendChild(panel);
  function render(){
    let html = '<button id="cook-close">✕ Close</button>';
    html += '<h2>Rosa\u2019s Valley Cookbook</h2>';
    html += '<p>' + CARDS.length + ' recipe cards, copied out ' +
      'fair from the bakery drawer. Cook in the kitchen tab; ' +
      'jar the surplus in the Preserves Pantry.</p>';
    html += '<div class="grid">';
    for(const card of CARDS){
      html += '<div class="card"><b>' + card.icon + ' ' +
        card.name + '</b>';
      html += '<small>Needs: ' + card.needs + '</small>';
      html += '<small>' + card.sells + '</small>';
      html += card.note + '</div>';
    }
    html += '</div>';
    panel.innerHTML = html;
    const close = document.getElementById('cook-close');
    if(close) close.onclick = () => { panel.hidden = true; };
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if(!panel.hidden) render();
  };
  document.addEventListener('keydown', event => {
    if(event.key === 'c' || event.key === 'C'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
  window.EmberCookbook = { cards: CARDS };
})();
