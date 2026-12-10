// The Valley Journal (build session, authored).
// Grandfather's diary, recovered from the farmhouse drawer.
// One entry unlocks per season; the rest are there for anyone
// who opens the journal with the J key and reads by lamplight.
(function valleyJournal(){
  const ENTRIES = [
    { season:'Spring', title:'The will',
      text:'If you are reading this, the farm is yours to lose. ' +
        'Five thousand gold before winter ends and the valley ' +
        'keeps you. Marta will pretend not to watch. She watches.' },
    { season:'Spring', title:'First peas',
      text:'Plant peas before you feel ready. Readiness is a ' +
        'summer luxury. The soil forgives early mistakes and ' +
        'remembers late ones.' },
    { season:'Spring', title:'On rain',
      text:'Rain is a hired hand you do not pay. Thank it by ' +
        'planting something thirsty the day before it comes.' },
    { season:'Spring', title:'The aqueduct',
      text:'My father cut that channel with a spade and a ' +
        'stubborn streak. Keep it clear and the top terrace ' +
        'never goes thirsty.' },
    { season:'Spring', title:'Flower Day',
      text:'Petals in the soup, petals in the well, petals ' +
        'in Marta\u2019s hair. She pretends to mind. She does not.' },
    { season:'Summer', title:'Long light',
      text:'Work the cool hours, nap through the white ones. ' +
        'A farmer who fights noon loses to noon.' },
    { season:'Summer', title:'Tomatoes',
      text:'Water deep, water rare, and never wet the leaves ' +
        'at dusk. Rosa pays double for the unblemished ones.' },
    { season:'Summer', title:'The pond',
      text:'Finn says fish bite when it ripples. Finn also ' +
        'says the duck owes him money. Believe the first.' },
    { season:'Summer', title:'Solstice Fair',
      text:'Bunting, pies, and Plum judging scarecrows like ' +
        'it is a matter of state. Enter one. Win or learn.' },
    { season:'Summer', title:'Bees',
      text:'Wren\u2019s grandfather kept bees on this hill. ' +
        'Plant bee balm and the hives pay rent in honey.' },
    { season:'Autumn', title:'Heavy baskets',
      text:'Harvest is not a day, it is a weather system. ' +
        'Eat, sleep, pick, repeat. The festival waits for no one.' },
    { season:'Autumn', title:'Pumpkins',
      text:'A pumpkin is a promise you make in spring and ' +
        'keep in October. Keep it well and it feeds the lane.' },
    { season:'Autumn', title:'The deed wall',
      text:'Eighty deeds sounds like vanity until you are ' +
        'cold and tired and one ribbon from done. Then it ' +
        'is a handrail.' },
    { season:'Autumn', title:'Compost',
      text:'Everything the farm throws away, the farm wants ' +
        'back. Leaves, tops, peelings. Gold is just rot ' +
        'that waited.' },
    { season:'Autumn', title:'Market day',
      text:'Sell on market day, buy the day after. The whole ' +
        'valley knows it and the whole valley forgets it.' },
    { season:'Winter', title:'Quiet fields',
      text:'Let the terraces rest under snow. Mend tools, ' +
        'jar preserves, and count what the year taught you.' },
    { season:'Winter', title:'Lantern Night',
      text:'Every kindness comes home glowing. If your ' +
        'doorstep is bare, you know what next year is for.' },
    { season:'Winter', title:'The reckoning',
      text:'Five thousand gold. Not because gold matters, ' +
        'but because a farm that feeds itself can feed ' +
        'anyone. That was always the test.' },
    { season:'Winter', title:'Seed bank',
      text:'Marta sorted the vault by season in 1962 and ' +
        'has defended the system ever since. Deposit ' +
        'surplus; withdraw hope in February.' },
    { season:'Winter', title:'Last entry',
      text:'The valley is kinder than it looks and harder ' +
        'than it promises. Grow something. Share it. ' +
        'That is the whole secret, and it works.' },
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#journal-btn{position:fixed;right:18px;bottom:114px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#journal-btn:hover{background:#ffefc4}',
    '#journal-panel{position:fixed;inset:6vh 14vw;z-index:43;overflow:auto;',
    'background:linear-gradient(170deg,#fdf5e5,#f0dfba);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:26px 34px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#journal-panel h2{margin:0 0 4px;font-size:30px}',
    '#journal-panel h3{margin:20px 0 6px;color:#6d4423;font-size:19px}',
    '#journal-panel p{line-height:1.6;font-size:16px;margin:4px 0 12px}',
    '#journal-panel .season{color:#986b3b;font-weight:700;',
    'letter-spacing:.14em;text-transform:uppercase;font-size:12px}',
    '#journal-close{float:right;font:700 15px Georgia,serif;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:7px 15px;cursor:pointer}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'journal-btn';
  button.textContent = '📔 Grandfather\u2019s journal (J)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'journal-panel';
  panel.hidden = true;
  document.body.appendChild(panel);
  function render(){
    let html = '<button id="journal-close">✕ Close</button>';
    html += '<h2>Grandfather\u2019s Journal</h2>';
    html += '<p>' + ENTRIES.length + ' entries, recovered ' +
      'from the farmhouse drawer and kept by lamplight.</p>';
    let lastSeason = '';
    for(const entry of ENTRIES){
      if(entry.season !== lastSeason){
        html += '<p class="season">' + entry.season + '</p>';
        lastSeason = entry.season;
      }
      html += '<h3>' + entry.title + '</h3>';
      html += '<p>' + entry.text + '</p>';
    }
    panel.innerHTML = html;
    const close = document.getElementById('journal-close');
    if(close) close.onclick = () => { panel.hidden = true; };
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if(!panel.hidden) render();
  };
  document.addEventListener('keydown', event => {
    if(event.key === 'j' || event.key === 'J'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
  window.EmberJournal = { entries: ENTRIES };
})();
