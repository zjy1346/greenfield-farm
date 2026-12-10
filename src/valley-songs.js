// Valley Songs & Sayings (build session, authored).
// The lane's music and proverbs, collected by Marta over
// sixty years and pinned inside the farmhouse door.
// Toggle with the Songs button or the M key is taken, so: K.
(function valleySongs(){
  const SONGS = [
    { title:'The Terrace Song', season:'Spring',
      lines:['Step by step the hill is ours,',
             'Stone by stone and hour by hour,',
             'Plant the pea and trust the rain,',
             'Spring comes back to Ember Lane.'] },
    { title:'Aqueduct Lullaby', season:'Spring',
      lines:['Water walking down the hill,',
             'Singing soft and singing still,',
             'Sleep, my beds, the channel keeps',
             'Watch while all the valley sleeps.'] },
    { title:'Solstice Reel', season:'Summer',
      lines:['Dance the longest day away,',
             'Bunting bright and pies on trays,',
             'Finn has caught the silver one,',
             'Summer\u2019s here and work is fun.'] },
    { title:'Tomato Weather', season:'Summer',
      lines:['Red on the vine and gold on the hill,',
             'Water at dawn and the beds drink their fill,',
             'Rosa is waiting with flour and fire,',
             'Summer pays back every desire.'] },
    { title:'Harvest Home', season:'Autumn',
      lines:['Baskets heavy, backs are sore,',
             'Pumpkins piled beside the door,',
             'Every neighbour, every friend,',
             'Harvest home and summer\u2019s end.'] },
    { title:'The Deed Wall', season:'Autumn',
      lines:['Eighty deeds upon the wall,',
             'First sprout counted, last of all,',
             'Ribbon, ribbon, hear the call,',
             'Emberbrook remembers all.'] },
    { title:'Lantern Night', season:'Winter',
      lines:['Lantern, lantern, doorstep bright,',
             'Every kindness home tonight,',
             'Snow on terraces, warm within,',
             'Let the quiet year begin.'] },
    { title:'Seed Bank Carol', season:'Winter',
      lines:['Keep the seed and keep the faith,',
             'February is not too late,',
             'Marta sorted, vault is deep,',
             'Spring is only fast asleep.'] },
  ];
  const SAYINGS = [
    'A farm is a promise you renew every morning.',
    'Water deep, water rare, thank the rain.',
    'Marta is watching. Marta is always watching.',
    'Gold crops go to those who show up daily.',
    'Never tap a hive twice; once is gossip.',
    'A good fence is a promise (Tam).',
    'The duck owes Finn money. Allegedly.',
    'Sell on market day, buy the day after.',
    'Compost is gold that waited.',
    'Plant peas before you feel ready.',
    'Rosa judges the crust first.',
    'Plum\u2019s budget is mostly jam.',
    'Pepper digs; Biscuit supervises.',
    'Lantern Night repays every friendship.',
    'Eighty deeds, none of them given.',
    'The aqueduct sings on still evenings.',
    'Winter is for jars, tools and plans.',
    'A pumpkin is a promise kept in October.',
    'Bees know the weather first.',
    'Grow something. Share it. That is the secret.',
  ];
  const style = document.createElement('style');
  style.textContent = [
    '#songs-btn{position:fixed;right:18px;bottom:210px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#songs-btn:hover{background:#ffefc4}',
    '#songs-panel{position:fixed;inset:6vh 12vw;z-index:45;overflow:auto;',
    'background:linear-gradient(170deg,#fdf5e5,#f0dfba);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:26px 34px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#songs-panel h2{margin:0 0 4px;font-size:30px}',
    '#songs-panel h3{margin:20px 0 4px;color:#6d4423;font-size:19px}',
    '#songs-panel p{line-height:1.6;margin:2px 0}',
    '#songs-panel .season{color:#986b3b;font-weight:700;',
    'letter-spacing:.14em;text-transform:uppercase;font-size:12px}',
    '#songs-panel li{line-height:1.55;margin:3px 0}',
    '#songs-close{float:right;font:700 15px Georgia,serif;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:7px 15px;cursor:pointer}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'songs-btn';
  button.textContent = '🎵 Songs & sayings (K)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'songs-panel';
  panel.hidden = true;
  document.body.appendChild(panel);
  function render(){
    let html = '<button id="songs-close">✕ Close</button>';
    html += '<h2>Valley Songs &amp; Sayings</h2>';
    html += '<p>' + SONGS.length + ' songs and ' + SAYINGS.length +
      ' sayings, collected by Marta over sixty years.</p>';
    for(const song of SONGS){
      html += '<p class="season">' + song.season + '</p>';
      html += '<h3>' + song.title + '</h3>';
      for(const line of song.lines)
        html += '<p><i>' + line + '</i></p>';
    }
    html += '<h3>Sayings of the lane</h3><ul>';
    for(const saying of SAYINGS)
      html += '<li>' + saying + '</li>';
    html += '</ul>';
    panel.innerHTML = html;
    const close = document.getElementById('songs-close');
    if(close) close.onclick = () => { panel.hidden = true; };
  }
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    if(!panel.hidden) render();
  };
  document.addEventListener('keydown', event => {
    if(event.key === 'k' || event.key === 'K'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
  window.EmberSongs = { songs: SONGS, sayings: SAYINGS };
})();
