// The Valley Map (build session, authored).
// A hand-drawn style gazetteer of Emberbrook: every place
// worth walking to, who you will meet there, and when.
// Toggle with the Map button or the L key.
(function valleyMap(){
  const PLACES = [
    { name:'The Terraces', icon:'🪜', where:'Centre hill',
      who:'You, mostly', when:'Every working day',
      note:'Seventy-two beds in dry-stone steps. The whole ' +
        'valley can see how your season is going.' },
    { name:'Farmhouse', icon:'🏠', where:'West slope',
      who:'Biscuit the cat', when:'Sleep, letters, journal',
      note:'Grandfather\u2019s house, your house now. The ' +
        'mailbox flag means the valley has news.' },
    { name:'The Greenhouse', icon:'🪴', where:'West slope',
      who:'Orchids in January', when:'Any season',
      note:'Six glass beds that ignore the calendar. ' +
        'Irrigation recommended, patience required.' },
    { name:'Market Stalls', icon:'🧺', where:'East and west lanes',
      who:'Everyone, eventually', when:'Market day, every fifth',
      note:'Striped awnings and honest scales. Sell here ' +
        'when prices run half as high again.' },
    { name:'The Aqueduct', icon:'💧', where:'Top terrace',
      who:'Wren\u2019s bees', when:'Always flowing',
      note:'Millstream water on a stone bridge. It sings ' +
        'quietly on still evenings.' },
    { name:'The Windmill', icon:'🌬️', where:'North-east hill',
      who:'The miller', when:'When the wind remembers',
      note:'Grinds Rosa\u2019s flour. Sails turning means ' +
        'bread tomorrow.' },
    { name:'The Pond', icon:'🎣', where:'South-west',
      who:'Finn and the ducks', when:'When it ripples',
      note:'Fish bite on the ripple. The duck house is ' +
        'not a suggestion; it is a residence.' },
    { name:'East Pasture', icon:'🐑', where:'East meadow',
      who:'Tam and the flock', when:'Counting time, twice daily',
      note:'Sheep, goats, alpacas and one very serious ' +
        'donkey. Patch the fence when asked.' },
    { name:'The Orchard', icon:'🍎', where:'North lane',
      who:'Windfalls for Marta', when:'Fruit every third day',
      note:'Apples first, then pears, figs and quinces ' +
        'as the valley grows richer.' },
    { name:'Bee Corner', icon:'🐝', where:'East edge',
      who:'Wren', when:'Honey mornings',
      note:'Hives stacked like small pagodas. Never tap ' +
        'twice; once is gossip.' },
    { name:'The Seed Bank', icon:'🌰', where:'Village lane',
      who:'Marta, defending the system', when:'Deposit days',
      note:'Seed savings that sprout interest. Sorted by ' +
        'season since 1962.' },
    { name:'Preserves Pantry', icon:'🍯', where:'Farmhouse cellar',
      who:'Jam, pickles, cheese wheels', when:'Festival eve',
      note:'Jar the surplus, sell it dear. Double on ' +
        'festivals, if you can wait that long.' },
    { name:'The Well', icon:'🪣', where:'South lane',
      who:'Anyone thirsty', when:'Dry spells',
      note:'Stone ring, wooden bucket, cold water. The ' +
        'valley\u2019s oldest meeting place.' },
    { name:'Picnic Green', icon:'🧺', where:'South-east',
      who:'Rosa, on Sundays', when:'Fine weather',
      note:'Chequered cloth, cheese board, and gossip ' +
        'thrown in free.' },
    { name:'The Swing', icon:'🌳', where:'West green',
      who:'Whoever is youngest at heart', when:'Golden hour',
      note:'Two seats, one view of the terraces. ' +
        'Argument settled by height.' },
    { name:'Herb Spiral', icon:'🌿', where:'South garden',
      who:'Bees and cooks', when:'All season',
      note:'A stone spiral of herbs, warm at the top, ' +
        'damp at the bottom, exactly as herbs like it.' },
    { name:'Mushroom Ring', icon:'🍄', where:'East woods edge',
      who:'Foragers, quietly', when:'After rain',
      note:'A perfect circle. The valley does not discuss ' +
        'it, and picks respectfully.' },
    { name:'Lavender Rows', icon:'🪻', where:'Both edges',
      who:'Bees, again', when:'Summer',
      note:'Purple borders that hum. Cut for syrup, ' +
        'leave half for the hives.' },
    { name:'Sunflower Row', icon:'🌻', where:'North fence',
      who:'Everyone with a camera', when:'Late summer',
      note:'Thirteen sentinels facing the morning. ' +
        'The photo button exists for this.' },
    { name:'Lantern Lane', icon:'🏮', where:'Village lane',
      who:'The whole valley', when:'Winter, day eight',
      note:'Where friendship comes home glowing. ' +
        'Check your doorstep at dusk.' },
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#map-btn{position:fixed;right:18px;bottom:258px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#map-btn:hover{background:#ffefc4}',
    '#map-panel{position:fixed;inset:5vh 6vw;z-index:46;overflow:auto;',
    'background:linear-gradient(165deg,#fdf5e5,#efe0c2);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:22px 26px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#map-panel h2{margin:0 0 4px;font-size:30px}',
    '#map-panel .grid{display:grid;gap:10px;margin-top:14px;',
    'grid-template-columns:repeat(auto-fill,minmax(235px,1fr))}',
    '#map-panel .card{background:#fff8e3;border:1px solid #c9af85;',
    'border-radius:12px;padding:12px 14px;line-height:1.45}',
    '#map-panel .card b{font-size:16px}',
    '#map-panel .card small{display:block;color:#6d5a44;margin:2px 0}',
    '#map-close{float:right;font:700 15px Georgia,serif;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:7px 15px;cursor:pointer}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'map-btn';
  button.textContent = '🗺️ Valley map (L)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'map-panel';
  panel.hidden = true;
  document.body.appendChild(panel);
  function render(){
    let html = '<button id="map-close">✕ Close</button>';
    html += '<h2>Map of Emberbrook Valley</h2>';
    html += '<p>' + PLACES.length + ' places worth walking ' +
      'to, and who you will meet when you get there.</p>';
    html += '<div class="grid">';
    for(const place of PLACES){
      html += '<div class="card"><b>' + place.icon + ' ' +
        place.name + '</b>';
      html += '<small>' + place.where + ' · ' + place.when + '</small>';
      html += '<small>Who: ' + place.who + '</small>';
      html += place.note + '</div>';
    }
    html += '</div>';
    panel.innerHTML = html;
    const close = document.getElementById('map-close');
    if(close) close.onclick = () => { panel.hidden = true; };
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if(!panel.hidden) render();
  };
  document.addEventListener('keydown', event => {
    if(event.key === 'l' || event.key === 'L'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
  window.EmberMap = { places: PLACES };
})();
