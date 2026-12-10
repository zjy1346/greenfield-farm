// Emberbrook Field Guide (build session, authored).
// A readable in-game almanac: every season, crop family, animal,
// festival and valley landmark gets a short, honest entry.
// Toggle with the Guide button or the G key.
(function fieldGuide(){
  const ENTRIES = [
    { group:'Seasons', name:'Spring', icon:'🌱',
      text:'The soil remembers your grandfather\u2019s hands. Peas, ' +
        'strawberries and tulips wake first; rain is a friend.' },
    { group:'Seasons', name:'Summer', icon:'☀️',
      text:'Long light and thirsty beds. Tomatoes, melons and ' +
        'peppers love the heat; water before noon.' },
    { group:'Seasons', name:'Autumn', icon:'🍂',
      text:'Heavy baskets and the Harvest Festival. Pumpkins, ' +
        'wheat and grapes carry the valley through winter.' },
    { group:'Seasons', name:'Winter', icon:'❄️',
      text:'Quiet fields, warm windows. Frostberries and kale ' +
        'endure; Lantern Night repays every friendship.' },
    { group:'Crops', name:'Peas & beans', icon:'🫛',
      text:'Quick, forgiving and generous. The first crop most ' +
        'farmers harvest, and the backbone of spring orders.' },
    { group:'Crops', name:'Berries', icon:'🍓',
      text:'Strawberries in spring, glasshouse berries all year. ' +
        'Silver and gold berries fetch festival prices.' },
    { group:'Crops', name:'Roots', icon:'🥕',
      text:'Carrots, turnips, beets and radishes. Slow above ' +
        'ground, honest below it. Compost loves their tops.' },
    { group:'Crops', name:'Grains', icon:'🌾',
      text:'Wheat and barley for Rosa\u2019s ovens. A full terrace ' +
        'of grain at golden hour is the valley\u2019s postcard.' },
    { group:'Crops', name:'Gourds', icon:'🎃',
      text:'Pumpkins and melons take their time and pay it back. ' +
        'Plant early, water faithfully, harvest proudly.' },
    { group:'Crops', name:'Flowers', icon:'🌷',
      text:'Tulips, violets and orchids. Nobody eats them; ' +
        'everybody pays for them. Bees approve.' },
    { group:'Crops', name:'Herbs', icon:'🌿',
      text:'Basil, thyme, rosemary and chives. Small beds, ' +
        'steady money, and the kitchen is never without.' },
    { group:'Crops', name:'Orchard fruit', icon:'🍎',
      text:'Apples, pears, figs and quinces. Trees take seasons ' +
        'to mature and then give for years.' },
    { group:'Animals', name:'Hens & ducks', icon:'🐔',
      text:'Eggs every morning, opinions all day. Ducks claim ' +
        'the pond and pretend they own it.' },
    { group:'Animals', name:'Cows & goats', icon:'🐄',
      text:'Milk for custard, cheese for the pantry. Goats ' +
        'eat fences first and ask questions later.' },
    { group:'Animals', name:'Sheep & alpacas', icon:'🐑',
      text:'Wool for sweaters and yarn. Tam counts them twice ' +
        'a day and still argues with the total.' },
    { group:'Animals', name:'Pigs', icon:'🐷',
      text:'Truffle noses on trotters. A pig in the morning ' +
        'is worth two forage baskets by noon.' },
    { group:'Animals', name:'Horses & donkeys', icon:'🐴',
      text:'Speed and carrying power. The lane feels shorter ' +
        'with hooves under you.' },
    { group:'Animals', name:'Rabbits & turkeys', icon:'🐰',
      text:'Luck and festival feathers. Small animals, ' +
        'surprisingly large personalities.' },
    { group:'Animals', name:'Bees', icon:'🐝',
      text:'Honey, wax and pollination. Wren says never tap ' +
        'a hive twice; once is gossip.' },
    { group:'Animals', name:'Pepper & Biscuit', icon:'🐕',
      text:'The dog digs up seed, the cat supervises. Both ' +
        'accept payment in affection.' },
    { group:'Festivals', name:'Flower Day', icon:'🌸',
      text:'Spring, day six. Forage doubles and petals fall ' +
        'like slow confetti over the terraces.' },
    { group:'Festivals', name:'Solstice Fair', icon:'🎪',
      text:'Summer, day six. Fish sell for double and the ' +
        'bunting goes up across the lane.' },
    { group:'Festivals', name:'Harvest Festival', icon:'🎃',
      text:'Autumn, day ten. Everything sells for double. ' +
        'Bring pies; Rosa is judging.' },
    { group:'Festivals', name:'Lantern Night', icon:'🏮',
      text:'Winter, day eight. Friendship, repaid in gifts ' +
        'left glowing on your doorstep.' },
    { group:'Landmarks', name:'The terraces', icon:'🪜',
      text:'Seventy-two beds stepped into the hillside, ' +
        'held by dry-stone walls older than the village.' },
    { group:'Landmarks', name:'The aqueduct', icon:'💧',
      text:'Millstream water carried along the top terrace. ' +
        'It sings quietly on still evenings.' },
    { group:'Landmarks', name:'The windmill', icon:'🌬️',
      text:'Grinds Rosa\u2019s flour when the valley wind ' +
        'remembers its manners.' },
    { group:'Landmarks', name:'The greenhouse', icon:'🪴',
      text:'Six glass beds that ignore the calendar. ' +
        'Orchids in January, if you are patient.' },
    { group:'Landmarks', name:'The pond', icon:'🎣',
      text:'Finn\u2019s office. Fish bite when it ripples; ' +
        'patience, mostly.' },
    { group:'Landmarks', name:'The market stalls', icon:'🧺',
      text:'Striped awnings, honest scales, and gossip ' +
        'thrown in free with every purchase.' },
    { group:'Landmarks', name:'The seed bank', icon:'🌰',
      text:'A vault where seed savings sprout interest. ' +
        'Marta sorted it by season and brooks no mess.' },
    { group:'Landmarks', name:'The preserves pantry', icon:'🍯',
      text:'Jams, pickles and cheese wheels, waiting for ' +
        'festival prices and hungry neighbours.' },
    { group:'Villagers', name:'Old Marta', icon:'👵',
      text:'Your grandfather\u2019s oldest friend. Seeds, ' +
        'advice and judgement, in that order.' },
    { group:'Villagers', name:'Rosa the baker', icon:'🥐',
      text:'A good crust needs patience. So does a farm. ' +
        'Her festival pies are undefeated.' },
    { group:'Villagers', name:'Mayor Plum', icon:'🎩',
      text:'The valley budget is mostly jam, if he is honest. ' +
        'The duck is not his rival. Officially.' },
    { group:'Villagers', name:'Finn the fisher', icon:'🎣',
      text:'Rain makes the pond generous. Trade you a story ' +
        'for a strawberry.' },
    { group:'Villagers', name:'Wren the beekeeper', icon:'🐝',
      text:'Bees know the weather before the sky does. ' +
        'Honey keeps; kindness keeps longer.' },
    { group:'Villagers', name:'Tam the shepherd', icon:'🐑',
      text:'Sheep count themselves, if you let them. ' +
        'A good fence is a promise.' },
    { group:'Craft', name:'Quality tiers', icon:'✨',
      text:'Silver sells for more, gold for much more, and ' +
        'a sparkling crop is a small holiday.' },
    { group:'Craft', name:'Soil health', icon:'🪱',
      text:'Compost, rest and kindness. Legend soil grows ' +
        'crops a quarter faster.' },
    { group:'Craft', name:'The order board', icon:'📋',
      text:'Five slots, honest deadlines, bonus gold. ' +
        'The valley eats what you grow.' },
    { group:'Craft', name:'The deed wall', icon:'🏅',
      text:'Eighty deeds from first sprout to Farm Legend. ' +
        'Every one of them earned, none of them given.' },
    { group:'Craft', name:'Farm Legend', icon:'🏆',
      text:'Five thousand gold before winter\u2019s end and ' +
        'the farm is yours. The valley is watching.' },
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#guide-btn{position:fixed;right:18px;bottom:66px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#guide-btn:hover{background:#ffefc4}',
    '#guide-panel{position:fixed;inset:5vh 6vw;z-index:42;overflow:auto;',
    'background:linear-gradient(165deg,#fdf5e5,#efe0c2);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:22px 26px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#guide-panel h2{margin:0 0 4px;font-size:30px}',
    '#guide-panel h3{margin:18px 0 8px;color:#6d4423;font-size:19px}',
    '#guide-panel .grid{display:grid;gap:10px;',
    'grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}',
    '#guide-panel .card{background:#fff8e3;border:1px solid #c9af85;',
    'border-radius:12px;padding:12px 14px;line-height:1.45}',
    '#guide-panel .card b{font-size:16px}',
    '#guide-close{float:right;font:700 15px Georgia,serif;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:7px 15px;cursor:pointer}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'guide-btn';
  button.textContent = '📖 Field guide (G)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'guide-panel';
  panel.hidden = true;
  document.body.appendChild(panel);
  function render(){
    const groups = [];
    for(const entry of ENTRIES)
      if(!groups.includes(entry.group)) groups.push(entry.group);
    let html = '<button id="guide-close">✕ Close</button>';
    html += '<h2>Emberbrook Field Guide</h2>';
    html += '<p>' + ENTRIES.length + ' entries on the valley, ' +
      'its seasons, crops, animals, festivals and people.</p>';
    for(const group of groups){
      html += '<h3>' + group + '</h3><div class="grid">';
      for(const entry of ENTRIES){
        if(entry.group !== group) continue;
        html += '<div class="card"><b>' + entry.icon + ' ' +
          entry.name + '</b><br>' + entry.text + '</div>';
      }
      html += '</div>';
    }
    panel.innerHTML = html;
    const close = document.getElementById('guide-close');
    if(close) close.onclick = () => { panel.hidden = true; };
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if(!panel.hidden) render();
  };
  document.addEventListener('keydown', event => {
    if(event.key === 'g' || event.key === 'G'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
  window.EmberFieldGuide = { entries: ENTRIES };
})();
