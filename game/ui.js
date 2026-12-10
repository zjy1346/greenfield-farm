"use strict";

const el = (id) => document.getElementById(id);
const landscape=el('landscape'), worldCanvas=el('world'), fx=el('effects'), context=fx.getContext('2d');
const pages=el('pages'), dialog=el('modal');
const num=(n)=>Number(n).toLocaleString('en-US');
const percent=(a,b)=>Math.max(0,Math.min(100,a/b*100));
const html=(text)=>String(text).replace(/[&<>"']/g,(char)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const toolbelt=[
  ['hoe','⛏','Hoe','1'], ['seed','🌱','Plant','2'], ['water','💧','Water','3'], ['harvest','✂','Harvest','4'], ['fert','✦','Feed','5'],
];
const tabs=[['orders','Orders'],['shop','Shop'],['skills','Skills'],['bag','Bag']];
const held=new Set(), actions=new Map();
let actionIndex=0, currentHover=null, activePage='', hudKey='', activeDialog=null, banner=null, valley, viewPointer=null;
let phase=0, last=performance.now(), lastPaint=0, subtitle='', rainClock=0, canvasWidth=0, canvasHeight=0;
const markerNodes=new Map();
const prefersStill=window.matchMedia('(prefers-reduced-motion: reduce)');
const names={
  sleep:'Farmhouse · sleep', mail:'Mail from the valley', flock:'Collect wool & cheese', eggs:'Collect eggs',
  milk:'Collect milk', apples:'Pick apples', honey:'Collect honey', marta:'Old Marta', dog:'Pepper', cat:'Biscuit', fish:'Fishing pond',
};
const helpLines=[
  'Walk with WASD or the arrow keys. Click a bed to walk there and use the selected tool.',
  'Keys 1–5 select tools. E or Space works the nearest bed. Tab cycles seeds while the field is focused.',
  'N ends the day. P pauses. M mutes. R turns the camera.',
  'Visit villagers, gather wild food, and fish when the pond ripples. Collect products from animals, hives and orchard trees.',
  'The journal holds orders, seeds, upgrades, deeds, livestock and the kitchen. Earn 5,000 G to become a Farm Legend.',
];

function shortClock(hour){
  const minutes=Math.floor(hour*60), h=Math.floor(minutes/60);
  return (h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h>=12?' PM':' AM');
}

function metric(cls, glyph, primary, secondary){
  return `<div class="metric ${cls}"><span class="glyph ${cls==='money'?'coin':''}" aria-hidden="true">${glyph}</span><div><strong>${primary}</strong>${secondary}</div></div>`;
}

function toolName(){
  return toolbelt.find((item)=>item[0]===S.tool)?.[2]||'Hoe';
}

function renderHUD(){
  const clock=shortClock(S.time), fest=festivalToday();
  const inBag=CROPS.reduce((n,c)=>n+bagCount(c.id),0);
  const key=JSON.stringify([inBag,S.season,S.day,S.year,S.weather,S.forecast,S.gold,S.stamina,S.totalEarned,S.expand,S.tool,S.seed,S.seeds[S.seed],S.tab,S.fert,S.can,S.sprinkler,S.tut,clock]);
  if(key===hudKey)return;
  hudKey=key;
  el('conditions').innerHTML=
    metric('calendar','✷',`${SEASONS[S.season]} · Day ${S.day}`,`<small>Year ${S.year} · ${clock}</small>`) +
    metric('weather',WEATHERS[S.weather].e, WEATHERS[S.weather].n,`<small>Tomorrow · ${WEATHERS[S.forecast].n}</small>`) +
    metric('money','G',`${num(S.gold)} G`,`<small>${inBag} produce in bag</small>`) +
    metric('energy','ϟ',`${Math.round(S.stamina)} / ${staminaMax()}`,`<div class="energy-track" aria-label="Energy"><i style="width:${percent(S.stamina,staminaMax())}%"></i></div>`);
  const newSubtitle=S.tut<8?GUIDE[S.tut]:fest?fest.desc:`${S.plots.length} beds · ${marketDay()?'Market day':'Year '+S.year}`;
  if(newSubtitle!==subtitle){
    subtitle=newSubtitle;
    const name=fest?fest.name:S.tut<8?'The homestead':shot==='rain'?'Summer rain':S.time>=15.1?'Golden hour':'The homestead';
    el('landmark').innerHTML=`<strong>${html(name)}</strong><small>${S.tut<8?'<span>Guide '+(S.tut+1)+'/8</span> · ':''}${html(subtitle)}</small>`;
  }
  const tools=el('tools');
  if(!tools.firstElementChild){
    tools.innerHTML=toolbelt.map(([id,icon,title,key])=>`<button type="button" class="tool" data-tool="${id}" aria-label="${title} (${key})"><span class="symbol" aria-hidden="true">${icon}</span><span><b>${title}</b><small>KEY ${key}</small></span></button>`).join('');
  }
  const guideTool=['hoe','seed','water','sleep','harvest'][S.tut];
  for(const tool of tools.children){
    tool.setAttribute('aria-pressed',String(tool.dataset.tool===S.tool));
    tool.classList.toggle('is-guide',tool.dataset.tool===guideTool);
  }
  const seed=el('seed-picker');
  const seedKey=[S.season,S.seed,S.seeds[S.seed],...CROPS.filter((c)=>c.season===S.season).map((c)=>S.seeds[c.id])].join('/');
  if(seed.dataset.key!==seedKey){
    seed.dataset.key=seedKey;
    const focused=seed.contains(document.activeElement);
    const available=CROPS.filter((c)=>c.season===S.season || c.id===S.seed);
    seed.innerHTML=`<label for="active-seed">Seed pouch</label><select id="active-seed">${available.map((c)=>
      `<option value="${c.id}" ${c.id===S.seed?'selected':''}>${c.emoji} ${html(c.name)} ×${S.seeds[c.id]}</option>`).join('')}</select>`;
    if(focused)el('active-seed').focus({preventScroll:true});
  }
  const footer=el('journal-foot');
  if(!footer.firstElementChild){
    footer.innerHTML='<button type="button" class="paper-button primary sleep" data-top="sleep">☾ Sleep <kbd>N</kbd></button><div id="progress"></div>';
  }
  el('progress').innerHTML=`<b>${num(S.totalEarned)} / ${num(GOAL)} G</b><small>Farm Legend · Can L${S.can} · Feed ×${S.fert}${S.sprinkler?' · Sprinkler':''}</small><div class="goal-track"><i style="width:${percent(S.totalEarned,GOAL)}%"></i></div>`;
}

function button(label, action, primary=false, title=''){
  const id=++actionIndex;
  actions.set(id,action);
  return `<button type="button" data-action="${id}" class="paper-button ${primary?'primary':''}" ${title?'title="'+html(title)+'"':''}>${html(label)}</button>`;
}
function searchLink(id,label){
  return `<button type="button" class="paper-button" data-jump="${id}">${html(label)}</button>`;
}
function subhead(title, detail='', id=''){
  return `<div class="subhead" ${id?'id="'+id+'"':''}><h4>${html(title)}</h4><span>${html(detail)}</span></div>`;
}
function intro(title,copy=''){
  return `<h3>${html(title)}</h3>${copy?'<p class="page-intro">'+html(copy)+'</p>':''}`;
}
function entry(icon,title,details,aside='',ready=false){
  return `<article class="entry ${ready?'ready':''}"><span class="emblem" aria-hidden="true">${icon}</span><div class="text"><strong>${title}</strong>${details?'<small>'+details+'</small>':''}</div>${aside?'<div class="stack">'+aside+'</div>':''}</article>`;
}
function value(text){return `<span class="value">${html(text)}</span>`}
function pips(level){
  return `<span class="pips" aria-label="${level} of 3">${[0,1,2].map((i)=>`<i class="${i<level?'on':''}"></i>`).join('')}</span>`;
}
function price(n,action,label){
  return button(label||num(n)+' G',()=>{
    if(S.gold<n){sfx('error');msg('You need '+num(n)+' G for that.');return}
    S.gold-=n;action();checkAch();save();
  },false);
}
function stamps(data,earned){
  return '<div class="stamps">'+data.map(([id,name,icon])=>`<span class="stamp ${earned(id)?'':'is-locked'}" title="${html(name)}" aria-label="${html(name)}">${icon}</span>`).join('')+'</div>';
}

function orderPage(){
  return intro('Order board','Deliver fresh produce for gold and a bonus.')+
    '<div class="entries">'+(S.orders.length?S.orders.map((order)=>{
      const c=CROP[order.crop], count=bagCount(order.crop), ready=count>=order.qty;
      return entry(c.emoji,html(c.name)+' × '+order.qty,`${count} packed · ${order.days}d left`,
        value(num(orderPay(order))+' G')+(ready?button('Deliver',()=>deliver(order),true):''),ready);
    }).join(''):'<p class="empty">New orders arrive at sunrise.</p>')+'</div>'+
    subhead('Crop almanac',Object.keys(S.seenCrops).length+' / '+CROPS.length+' grown')+
    stamps(CROPS.map((c)=>[c.id,c.name,c.emoji]),(id)=>S.seenCrops[id]);
}

function shopPage(){
  const next=EXPAND[S.expand+1];
  const upgrades=[
    ['💧','Watering can',`Level ${S.can} · reaches ${2*S.can-1} beds`,[null,150,350,null][S.can],()=>{S.can++;sfx('level')}],
    ['✦','Plant food',`${S.fert} in your bag · faster growth`,15,()=>{S.fert++;sfx('coin')}],
    ['⛲','Sprinkler','Waters the field each morning',S.sprinkler?null:600,()=>{S.sprinkler=true;sfx('level')}],
    ['🪶','Scarecrow','Keeps crows out of your crops',S.scarecrow?null:250,()=>{S.scarecrow=true;sfx('level')}],
    ['🌱','Mystery seeds','Two seeds from this season or next',10,()=>{
      const available=CROPS.filter((c)=>c.season===S.season||c.season===(S.season+1)%4);
      const choice=available[Math.floor(Math.random()*available.length)];S.seeds[choice.id]+=2;sfx('coin');msg('Two '+choice.name.toLowerCase()+' seeds.')}],
    ['🍎','Orchard tree',`${S.trees} / 3 trees · fruit every third day`,S.trees>=3?null:300,()=>{S.trees++;sfx('level')}],
    ['🐕','Adopt Pepper','A friend who digs up seeds',S.dog?null:400,()=>{S.dog=true;S.dogX=S.px+52;S.dogY=S.py+16;sfx('bark')}],
    ['▤','Terrace expansion',next?`Open ${next.cols} × ${next.rows} beds`:'The full 72-bed field',next?.cost??null,()=>{
      const oldColumns=cols(), old=S.plots;
      S.expand++;
      const grown=blankPlots(next.cols*next.rows);
      old.forEach((plot,i)=>{grown[Math.floor(i/oldColumns)*next.cols+i%oldColumns]=plot});
      S.plots=grown;
      sfx('level');
    }],
  ];
  return intro(SEASONS[S.season]+' seed shop','Select any seed in the pouch below the field.')+
    '<div class="section-links">'+searchLink('upgrades','Farm upgrades')+searchLink('tool-upgrades','Tool tiers')+'</div>'+
    '<div class="entries">'+CROPS.filter((c)=>c.season===S.season).map((c)=>entry(c.emoji,html(c.name)+' × '+S.seeds[c.id],
      `${c.days}d to grow · sells for ${c.sell} G`,price(c.seed,()=>{S.seeds[c.id]++;sfx('coin');guideAdvance(6)}))).join('')+'</div>'+
    subhead('Farm upgrades','', 'upgrades')+'<div class="entries">'+upgrades.map(([icon,name,details,cost,apply])=>
      entry(icon,name,details,cost===null?value('Owned'):price(cost,()=>{apply();guideAdvance(6)}))).join('')+'</div>'+
    subhead('Tool tiers',TOOLS.length+' tools · 3 tiers','tool-upgrades')+'<div class="entries">'+TOOLS.map(([id,icon,name])=>{
      const level=S.toolLv[id]||0,cost=120+level*180;
      return entry(icon,html(name)+pips(level),['Unupgraded','Wood','Brass','Embersteel'][level]+' · less energy per action',
        level>=3?value('Max'):price(cost,()=>{S.toolLv[id]=level+1;sfx('level');guideAdvance(6)}));
    }).join('')+'</div>';
}

function skillsPage(){
  return intro('Valley skills','Train at three levels and earn a place on the deed wall.')+
    '<div class="section-links">'+searchLink('deed-wall','View deeds')+'</div>'+
    '<div class="entries">'+SKILLS.map((skill)=>{
      const level=skillLv(skill.id), cost=skill.cost[level];
      return entry(skill.e,html(skill.name)+pips(level),html(skill.desc),
        level>=3?value('Mastered'):price(cost,()=>{
          S.skills[skill.id]=level+1;sfx('level');guideAdvance(6);
          S.bannerReq={title:skill.e+' '+skill.name+' '+(level+1),sub:skill.desc};
        },num(cost)+' G'));
    }).join('')+'</div>'+
    subhead('Deed wall',ACH.filter((a)=>S.ach[a.id]).length+' / '+ACH.length,'deed-wall')+
    stamps(ACH.map((a)=>[a.id,a.name,a.e]),(id)=>S.ach[id]);
}

const animalShop = [
  ['chickens','🐔','Hens',150,6,'Eggs','eggs','eggsReady'],['hives','🐝','Beehives',250,3,'Valley honey','honey','honeyReady'],
  ['cows','🐄','Cows',600,3,'Milk','milk','milkReady'],['sheep','🐑','Sheep',300,4,'Wool','flock','woolReady'],
  ['goats','🐐','Goats',450,3,'Cheese','flock','cheeseReady'],['pigs','🐖','Pigs',350,3,'Hunt for truffles'],
  ['ducks','🦆','Ducks',200,4,'Pond eggs','eggs','eggsReady'],['horses','🐴','Horses',800,2,'Walk faster'],
  ['rabbits','🐇','Rabbits',250,4,'Brighter forage markers'],['alpacas','🦙','Alpacas',600,3,'Wool','flock','woolReady'],
  ['donkeys','🫏','Donkeys',500,2,'Lower tool effort'],['turkeys','🦃','Turkeys',280,4,'Eggs','eggs','eggsReady'],
];

function bagPage(){
  const harvest=CROPS.filter((crop)=>bagCount(crop.id));
  const goods=Object.keys(ING).filter((id)=>ingCount(id)>0);
  const sellTotal=goods.reduce((total,id)=>total+ingCount(id)*ING[id].sell,0);
  const recipes=[...RECIPES].sort((a,b)=>+!!S.dishes[b.id]-+!!S.dishes[a.id] || +canCook(b)-+canCook(a));
  return intro('Farm bag','Sell, cook or eat what the valley gives you.')+
    '<div class="section-links">'+searchLink('animals','Animals')+searchLink('pantry','Pantry')+searchLink('kitchen','Kitchen')+'</div>'+
    '<div class="entries">'+(harvest.length?harvest.map((c)=>{
      const b=S.bag[c.id];
      const quality=[b.n?b.n+' plain':'',b.s?b.s+' silver':'',b.g?b.g+' gold':'',b.sp?b.sp+' sparkle':''].filter(Boolean).join(' · ');
      return entry(c.emoji,html(c.name)+' × '+bagCount(c.id),quality,
        button('Sell one',()=>{
          const k=['sp','g','s','n'].find((k)=>b[k]>0);
          if(!k)return;
          b[k]--;const sale=sellValue(c.id,k==='g'?2:k==='s'?1:0,k==='sp');gainGold(sale);sfx('coin');msg('Sold for '+sale+' G.');save();
        })+button('Eat one',()=>{
          if(!takeOne(c.id))return;
          addEnergy(15);sfx('eat');save();
        }));
    }).join(''):'<p class="empty">Your next harvest belongs here.</p>')+'</div>'+
    subhead('Pantry',goods.length?num(sellTotal)+' G total':'','pantry')+'<div class="entries">'+
    (goods.length?entry('🧺','Ranch goods & forage',goods.map((id)=>ING[id].e+' ×'+ingCount(id)).join(' '),button('Sell all',()=>{
      let payout=0;
      for(const id of goods){
        const count=ingCount(id);
        if(id in S.ranch)S.ranch[id]=0;else delete S.forageBag[id];
        payout+=count*ING[id].sell;
      }
      gainGold(payout);sfx('coin');msg('Sold the pantry goods for '+num(payout)+' G.');save();
    },true)):'<p class="empty">Collect goods from the yard and the valley.</p>')+'</div>'+
    subhead('Kitchen',RECIPES.length+' recipes','kitchen')+
    '<div class="entries">'+recipes.map((recipe)=>{
      const count=S.dishes[recipe.id]||0, ready=canCook(recipe);
      return entry(recipe.e,html(recipe.name)+(count?' × '+count:''),
        `${ingEmoji(recipe.a)} + ${ingEmoji(recipe.b)} · ${recipe.sell} G · +${recipe.energy} energy`,
        (ready?button('Cook',()=>cook(recipe),true):'')+(count?
          button('Eat',()=>{if(!S.dishes[recipe.id])return;S.dishes[recipe.id]--;addEnergy(recipe.energy);sfx('eat');save()})+
          button('Sell',()=>{if(!S.dishes[recipe.id])return;S.dishes[recipe.id]--;gainGold(dishPrice(recipe));sfx('coin');save()}):''),ready);
    }).join('')+'</div>'+
    subhead('The yard','Livestock & hives','animals')+'<div class="entries">'+animalShop.map(([id,icon,name,cost,max,note,collect,stock])=>{
      const count=S[id]||0;
      return entry(icon,`${name} · ${count} / ${max}`,note+(stock&&S[stock]?' · '+S[stock]+' ready':''),
        (count<max?price(cost,()=>{S[id]=count+1;sfx(id==='chickens'?'cluck':id==='cows'?'moo':'gift');guideAdvance(6)}):value('Full'))+
        (count&&collect&&S[stock]?button('Collect',()=>interactObject(collect),true):''));
    }).join('')+'</div>';
}
function renderPage(){
  const nextTab=Object.hasOwn(journalPages,S.tab)?S.tab:'orders';
  const change=activePage!==nextTab;
  const scroll=change?0:pages.scrollTop;
  const focus=pages.contains(document.activeElement)?document.activeElement:null;
  const focusIndex=focus?[...pages.querySelectorAll('button')].indexOf(focus):-1;
  activePage=nextTab;
  if(!el('tabs').firstElementChild){
    el('tabs').innerHTML=tabs.map(([id,label])=>`<button type="button" data-tab="${id}">${label}</button>`).join('');
  }
  for(const tab of el('tabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.tab===nextTab));
  actions.clear();
  actionIndex=0;
  pages.innerHTML=journalPages[nextTab]();
  pages.scrollTop=scroll;
  if(focusIndex>=0&&!change)pages.querySelectorAll('button')[focusIndex]?.focus({preventScroll:true});
}
const journalPages={orders:orderPage,shop:shopPage,skills:skillsPage,bag:bagPage};

function canCook(recipe){
  return recipe.a===recipe.b?ingCount(recipe.a)>=2:ingCount(recipe.a)>0&&ingCount(recipe.b)>0;
}
function cook(recipe){
  if(!canCook(recipe))return;
  ingTake(recipe.a);ingTake(recipe.b);
  S.dishes[recipe.id]=(S.dishes[recipe.id]||0)+1;
  sfx('cook');guideAdvance(7);msg(recipe.name+' is still warm.');save();
}
function dishPrice(recipe){
  return Math.round(recipe.sell*(1+.1*skillLv('tongue'))*(1+.12*skillLv('cook'))*salesMultiplier());
}
function addEnergy(amount){
  S.stamina=Math.min(staminaMax(),S.stamina+amount);msg('+'+amount+' energy.');
}

function popup(){
  if(S.title)return {title:STORY.title,lines:STORY.intro,launch:true};
  return S.overlay;
}
function syncDialog(force=false){
  const model=popup();
  const key=model?JSON.stringify(model)+[muted,musicOn,ambOn].join(''):'';
  if(!force&&key===activeDialog)return;
  activeDialog=key;
  if(!model){if(dialog.open)dialog.close();return}
  dialog.removeAttribute('aria-label');dialog.setAttribute('aria-labelledby','dialog-title');
  const settings=[
    ['Sound effects',!muted,'sounds'],['Generative music',musicOn,'music'],['Valley ambience',ambOn,'ambience'],
  ];
  dialog.innerHTML=`<div class="crest" aria-hidden="true">✷</div><h2 id="dialog-title">${html(model.title)}</h2>`+
    (model.settings?settings.map(([name,on,id])=>`<div class="settings-row"><span>${name}</span><button type="button" class="paper-button" data-setting="${id}" aria-pressed="${on}">${on?'On':'Off'}</button></div>`).join('')+
      '<p>Progress autosaves to this browser. M mutes the sound.</p>':model.lines.map((line)=>'<p>'+html(line)+'</p>').join(''))+
    `<button autofocus type="button" class="paper-button primary modal-action" data-top="resume">${model.launch?(S.day>1||S.totalEarned>0?'Continue the year':'Begin the year'):'Back to the farm'}</button>`;
  if(!dialog.open)dialog.showModal();
}
function resume(){
  if(S.title){S.title=false;sfx('wake');save()}
  S.overlay=null;S.paused=false;held.clear();
  syncDialog();landscape.focus({preventScroll:true});
}
function enteredTool(id){
  S.tool=id;sfx('click');renderHUD();
}
function nearestBed(){
  let best=-1, distance=100;
  for(let i=0;i<S.plots.length;i++){
    const r=plotRect(i), here=Math.hypot(S.px-(r.x+r.w/2),S.py-(r.y+r.h/2));
    if(here<distance){distance=here;best=i}
  }
  if(best>=0)interact(best);else msg('Walk closer to a bed, or click it.');
}
function useTarget(id,index){
  if(S.title||S.overlay||S.paused)return;
  audio();
  if(id==='plot'){
    const r=plotRect(index);
    S.px=r.x+r.w/2;S.py=r.y+r.h/2+Math.min(17,r.h*.27);
    S.face=.22;
    interact(index);
  }else interactObject(id,index);
  refresh();
}
function refresh(){
  renderHUD();
  renderPage();
  syncDialog();
}
function topAction(id){
  if(id==='resume'){resume();return}
  if(id==='help')S.overlay={title:'How to farm',lines:helpLines};
  if(id==='settings')S.overlay={title:'Settings',settings:true,lines:[]};
  if(id==='sleep')sleep();
  refresh();
}
function pause(){
  if(S.paused){resume();return}
  S.paused=true;S.overlay={title:'Paused',lines:['The valley holds its breath.','Press P to keep farming.']};
  held.clear();syncDialog();
}

function photograph(){
  if(!valley)return;
  valley.update(S,phase,0);
  const result=document.createElement('canvas'), source=valley.portrait();
  result.width=source.width;result.height=source.height;
  const paint=result.getContext('2d'), css=getComputedStyle(landscape);
  const gradient=paint.createLinearGradient(0,0,0,result.height);
  gradient.addColorStop(0,css.getPropertyValue('--sky-high').trim()||'#778983');
  gradient.addColorStop(1,css.getPropertyValue('--sky-low').trim()||'#eac49c');
  paint.fillStyle=gradient;paint.fillRect(0,0,result.width,result.height);
  paint.drawImage(source,0,0);
  paint.drawImage(fx,0,0,result.width,result.height);
  const a=document.createElement('a');
  a.href=result.toDataURL('image/png');a.download='emberbrook-farm.png';a.click();
  msg('A photograph for the mantelpiece.',2.5);
}

function cameraAction(id){
  if(id==='turn')valley?.turn();
  if(id==='in')valley?.zoom(.14);
  if(id==='out')valley?.zoom(-.14);
  if(id==='photo')photograph();
}

document.addEventListener('click',(event)=>{
  const clicked=event.target.closest('button');
  if(!clicked)return;
  const d=clicked.dataset;
  audio();
  if(d.top){topAction(d.top);return}
  if(d.setting){
    if(d.setting==='sounds')muted=!muted;
    if(d.setting==='music')musicOn=!musicOn;
    if(d.setting==='ambience')ambOn=!ambOn;
    syncDialog(true);dialog.querySelector(`[data-setting="${d.setting}"]`)?.focus();return;
  }
  if(d.tool){enteredTool(d.tool);landscape.focus({preventScroll:true});return}
  if(d.tab){S.tab=d.tab;sfx('tab');renderPage();save();return}
  if(d.action){sfx('press');actions.get(Number(d.action))?.();refresh();return}
  if(d.jump){
    const section=el(d.jump);
    if(section)pages.scrollTop+=section.getBoundingClientRect().top-pages.getBoundingClientRect().top-6;
    return;
  }
  if(d.view){cameraAction(d.view);return}
  if(d.interact){useTarget(d.interact,Number(d.index));return}
});
el('seed-picker').addEventListener('change',(event)=>{
  if(event.target.id!=='active-seed')return;
  S.seed=event.target.value;msg(CROP[S.seed].name+' seed in hand.');renderHUD();save();
  landscape.focus({preventScroll:true});
});
dialog.addEventListener('cancel',(event)=>{event.preventDefault();if(!S.title)resume()});
landscape.addEventListener('pointerdown',(event)=>{
  if(event.target!==worldCanvas||event.button!==0||!valley)return;
  landscape.focus({preventScroll:true});
  const target=valley.aim(event.clientX,event.clientY);
  if(target)useTarget(target.id,target.index);
});
landscape.addEventListener('pointermove',(event)=>{
  viewPointer=event.target===worldCanvas?{x:event.clientX,y:event.clientY}:null;
});
landscape.addEventListener('pointerleave',()=>{viewPointer=null});
window.addEventListener('blur',()=>held.clear());
window.addEventListener('keyup',(event)=>held.delete(event.key.toLowerCase()));
window.addEventListener('keydown',(event)=>{
  if(event.metaKey||event.altKey||event.ctrlKey)return;
  const key=event.key.toLowerCase(), focused=document.activeElement;
  if(S.paused&&key==='p'){event.preventDefault();resume();return}
  if(dialog.open || focused?.matches('input,select,textarea'))return;
  if(key==='tab'&&focused===landscape&&!event.shiftKey&&!event.repeat){
    event.preventDefault();
    const pool=CROPS.filter((c)=>c.season===S.season);
    S.seed=pool[(pool.findIndex((c)=>c.id===S.seed)+1)%pool.length].id;
    msg(CROP[S.seed].name+' seed in hand.');renderHUD();save();return;
  }
  if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(key)){
    if(focused===pages||pages.contains(focused))return;
    event.preventDefault();held.add(key);audio();return;
  }
  if(event.repeat || ((key===' '||key==='enter')&&focused?.tagName==='BUTTON'))return;
  const tool=toolbelt.find((item)=>item[3]===key);
  if(tool){enteredTool(tool[0]);return}
  if(key==='p'){pause();return}
  if(key==='m'){muted=!muted;msg(muted?'Sound muted.':'Sound restored.');return}
  if(key==='r'){cameraAction('turn');return}
  if(key==='n'){audio();sleep();refresh();return}
  if(key==='h'){topAction('help');return}
  if(key===' '||key==='e'){event.preventDefault();audio();nearestBed();refresh()}
});

function getTargetName(target){
  const {id,index}=target;
  if(id==='plot'){
    const plot=S.plots[index],crop=CROP[plot.crop];
    if(crop)return crop.name+' · '+(plot.stage===3?'Ready to harvest':Math.max(1, Math.ceil(crop.days-plot.grow))+'d to grow');
    return (plot.tilled?'Turned soil':'Bed '+(index+1))+' · '+toolName();
  }
  if(id==='villager')return VILLAGERS[index].name;
  if(id==='forage')return 'Gather '+ING[S.forage[index].type].name;
  return names[id]||'';
}

function updateLabels(){
  if(!valley)return;
  const live=new Set();
  for(const label of valley.labels()){
    const id=label.id+'-'+label.index;
    live.add(id);
    if(!markerNodes.has(id)){
      const button=document.createElement('button');
      button.type='button';button.className='marker';
      button.dataset.interact=label.id;button.dataset.index=label.index;
      el('markers').append(button);markerNodes.set(id,button);
    }
    const button=markerNodes.get(id);
    if(button.textContent!==label.title)button.textContent=label.title;
    button.dataset.kind=label.kind;
    button.setAttribute('aria-label',getTargetName(label));
    button.style.left=label.x+'px';button.style.top=label.y+'px';button.hidden=!label.visible;
  }
  for(const [id,node] of markerNodes){
    if(!live.has(id)){node.remove();markerNodes.delete(id)}
  }
}

function updatePointer(){
  currentHover=viewPointer&&valley&&!dialog.open?valley.aim(viewPointer.x,viewPointer.y):null;
  valley?.highlight(currentHover);
  worldCanvas.style.cursor=currentHover?'pointer':'default';
  const tip=el('hover-tip');
  tip.hidden=!currentHover;
  if(!currentHover)return;
  const bounds=landscape.getBoundingClientRect();
  tip.textContent=getTargetName(currentHover);
  tip.style.left=Math.max(90,Math.min(bounds.width-90,viewPointer.x-bounds.left))+'px';
  tip.style.top=Math.max(62,viewPointer.y-bounds.top)+'px';
}

function updates(dt){
  if(S.overlay||S.title||S.paused)return;
  const dx=+(held.has('d')||held.has('arrowright'))-+(held.has('a')||held.has('arrowleft'));
  const dy=+(held.has('s')||held.has('arrowdown'))-+(held.has('w')||held.has('arrowup'));
  S.walk=dx||dy?1:0;
  if(S.walk){
    const speed=195*(S.stamina<=0?.45:1)*(1+.25*skillLv('boots'))*(1+.18*(S.horses||0))/Math.hypot(dx,dy);
    S.dir=dx||S.dir;S.face=Math.atan2(dx,dy);
    S.px=Math.max(-123,Math.min(960,S.px+dx*speed*dt));S.py=Math.max(163,Math.min(748,S.py+dy*speed*dt));
    stepT-=dt;
    if(stepT<=0){stepT=.34/(1+.25*skillLv('boots'));sfx('step')}
  }
  if(!shot){
    S.catX+=(S.px-44*S.dir-S.catX)*Math.min(1,dt*2.2);S.catY+=(S.py+14-S.catY)*Math.min(1,dt*2.2);
    if(S.dog){
      S.dogX+=(S.px+52*S.dir-S.dogX)*Math.min(1,dt*2.6);S.dogY+=(S.py+16-S.dogY)*Math.min(1,dt*2.6);
    }
    S.catT-=dt;
    if(S.catT<=0){
      S.catT=40+Math.random()*40;const gift=1+Math.floor(Math.random()*3);
      gainGold(gift);floater(S.catX,S.catY-30,'Biscuit dug up '+gift+' G','#ffe9a8');
    }
    if(S.fishOn>0){S.fishOn-=dt;if(S.fishOn<=0)S.fishT=12+Math.random()*14}
    else {S.fishT-=dt;if(S.fishT<=0)S.fishOn=6}
    S.time+=dt*.11;
    if(S.time>=22){sleep();refresh()}
    music(dt);ambience(dt);saveT+=dt;
    if(saveT>5){saveT=0;save()}
  }
  if(S.msgT>0)S.msgT-=dt;
  if(S.toolAnim>0)S.toolAnim-=dt;
  if(S.comboT>0){S.comboT-=dt;if(S.comboT<=0)S.combo=0}
  if(S.bannerReq&&!banner){
    banner={...S.bannerReq,age:0};S.bannerReq=null;
    sfx(/festival|Market|Lantern/.test(banner.title)?'fanfare':'banner');
    const notice=el('event-banner');notice.innerHTML='<strong>'+html(banner.title)+'</strong><small>'+html(banner.sub)+'</small>';notice.hidden=false;
  }
  if(banner){banner.age+=dt;if(banner.age>=3.1){banner=null;el('event-banner').hidden=true}}
}

const rainPattern=Array.from({length:170},(_,i)=>[Math.sin(i*57.51)*.5+.5,Math.sin(i*18.62)*.5+.5,.5+(i%11)/11]);
function drawEffects(dt){
  const w=fx.clientWidth,h=fx.clientHeight;
  if(canvasWidth!==w||canvasHeight!==h){
    canvasWidth=w;canvasHeight=h;
    fx.width=Math.round(w*Math.min(devicePixelRatio||1,1.5));fx.height=Math.round(h*Math.min(devicePixelRatio||1,1.5));
  }
  if(!valley||w<1||h<1)return;
  const c=context;c.setTransform(fx.width/w,0,0,fx.height/h,0,0);c.clearRect(0,0,w,h);
  if(S.weather==='rain'||S.weather==='storm'){
    rainClock+=dt;
    c.lineWidth=.72;c.strokeStyle=S.weather==='storm'?'#e4f3d897':'#dbece270';c.beginPath();
    for(const [a,b,speed] of rainPattern){
      const x=((a*w-rainClock*65*speed)%(w+24)+w+24)%(w+24),y=(b*h+rainClock*340*speed)%(h+23);
      c.moveTo(x,y);c.lineTo(x-4*speed,y+16*speed);
    }
    c.stroke();
  }
  if(S.rainbow){
    const bands=['#da8f79','#e7ab66','#f1d184','#aacc85','#88b9be','#9d93bb'];
    bands.forEach((col,i)=>{
      c.globalAlpha=.34;c.strokeStyle=col;c.lineWidth=4.4;c.beginPath();c.arc(w*.43,h*.84,h*.58-i*4.6,Math.PI*1.15,Math.PI*1.90);c.stroke();
    });c.globalAlpha=1;
  }
  if(festivalToday()&&S.season===0){
    for(let i=0;i<24;i++){
      c.fillStyle=i%2?'#ffe5c1bd':'#f0c4c5af';c.beginPath();
      c.ellipse((i*119+phase*22*(1+i%3))%w,(i*61+phase*12*(1+i%4))%h,2.4,1.4,i,0,Math.PI*2);c.fill();
    }
  }
  const player=valley.player();
  const anchor=(x,y)=>valley.anchor(x,y,S);
  S.particles=S.particles.filter((part)=>part.t<part.life);
  c.globalAlpha=1;
  for(const p of S.particles){
    p.t+=dt;
    const a=anchor(p.x,p.y);
    c.globalAlpha=Math.max(0,1-p.t/p.life);c.fillStyle=p.col;c.beginPath();
    c.arc(a.x+p.vx*p.t*.35,a.y+p.vy*p.t*.37+p.t*p.t*34,p.r*.68,0,6.28);c.fill();
  }
  S.floaters=S.floaters.filter((f)=>f.t>0);
  for(const f of S.floaters){
    f.t-=dt;
    const a=anchor(f.x,f.y), y=a.y-20-(2.2-f.t)*24;
    c.globalAlpha=Math.max(0,Math.min(1,f.t*2.3));c.fillStyle=f.col;c.lineWidth=3;
    c.font='800 13px "DM Sans",sans-serif';c.textAlign='center';c.strokeStyle='#2c3128';
    c.strokeText(f.txt,a.x,y);c.fillText(f.txt,a.x,y);
  }
  S.pickups=S.pickups.filter((p)=>p.t<1);
  for(const p of S.pickups){
    p.t+=dt*1.6;
    const a=anchor(p.x,p.y);
    const blend=Math.min(1,p.t*p.t), x=a.x+(player.x-a.x)*blend,y=a.y+(player.y-a.y)*blend-Math.sin(blend*Math.PI)*27;
    c.globalAlpha=Math.min(1,1.5-blend);c.font='17px sans-serif';c.textAlign='center';c.fillText(p.emoji,x,y);
    if(p.t>=1)sfx('pop');
  }
  c.globalAlpha=1;
}

function tick(now){
  const dt=Math.min(.05,(now-last)/1000);
  last=now;
  if(!S.paused)phase+=prefersStill.matches?dt*.4:dt;
  updates(dt);renderHUD();syncDialog();
  if(valley&&now-lastPaint>=valley.frameInterval){
    const paintDt=S.paused?0:Math.min(.10,(now-lastPaint)/1000);
    lastPaint=now;
    updatePointer();
    valley.update(S,phase,paintDt);
    drawEffects(paintDt);
    updateLabels();
  }
  const toast=el('toast');
  toast.hidden=S.msgT<=0||S.title;
  if(!toast.hidden&&toast.textContent!==S.msg)toast.textContent=S.msg;
  requestAnimationFrame(tick);
}

function startValley(){
  const api={crops:CROP,villagers:VILLAGERS,grid:()=>({columns:cols(),rows:rows()}),plotRect,festivalToday,villagerState};
  try{
    valley=EmberWorld.createValley(worldCanvas,api);
    valley.update(S,0,0);
  }catch(error){
    console.error(error);
    valley=null;
    const notice=el('render-error');
    notice.hidden=false;
    notice.textContent='This valley needs WebGL 2. Enable hardware acceleration or open the file in a browser with WebGL 2 support.';
  }
  refresh();
  requestAnimationFrame(tick);
}
startValley();

// ---- v37 Valley panel (build session, authored) ----
// A journal-style overlay for the six valley systems: greenhouse,
// seed bank, compost and soil, preserves pantry, errands board
// and almanac trials. Toggle with the Valley button or V key.
(function valleyPanel(){
  const systems = window.EmberSystems;
  if(!systems) return;
  const style = document.createElement('style');
  style.textContent = [
    '#valley-btn{position:fixed;right:18px;bottom:18px;z-index:40;',
    'font:700 15px/1.2 Georgia,serif;color:#2b2118;background:#f3e6c8;',
    'border:2px solid #8b563b;border-radius:999px;padding:10px 18px;',
    'box-shadow:0 4px 14px rgba(43,33,24,.35);cursor:pointer}',
    '#valley-btn:hover{background:#ffefc4}',
    '#valley-panel{position:fixed;inset:4vh 4vw;z-index:41;overflow:auto;',
    'background:linear-gradient(160deg,#fdf5e5,#f3e6c8);color:#2b2118;',
    'border:2px solid #8b563b;border-radius:18px;padding:22px 26px;',
    'box-shadow:0 18px 50px rgba(43,33,24,.45);font-family:Georgia,serif}',
    '#valley-panel h2{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}',
    '#valley-panel h3{margin:20px 0 8px;font-size:20px;color:#6d4423}',
    '#valley-panel p{margin:4px 0 10px;line-height:1.45}',
    '#valley-panel .grid{display:grid;gap:10px;',
    'grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}',
    '#valley-panel .card{background:#fff8e3;border:1px solid #c9af85;',
    'border-radius:12px;padding:12px 14px}',
    '#valley-panel .card b{font-size:16px}',
    '#valley-panel .card small{display:block;color:#6d5a44;margin:3px 0 8px}',
    '#valley-panel button{font:700 13px Georgia,serif;color:#2b2118;',
    'background:#e8c15a;border:1px solid #8b563b;border-radius:999px;',
    'padding:6px 13px;cursor:pointer;margin-right:6px}',
    '#valley-panel button:hover{background:#f2d07a}',
    '#valley-panel button:disabled{opacity:.45;cursor:default}',
    '#valley-close{float:right;font-size:18px}',
    '#valley-panel .summary{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
    '#valley-panel .chip{background:#e9dcbc;border:1px solid #c9af85;',
    'border-radius:999px;padding:5px 12px;font-weight:700;font-size:13px}',
  ].join('');
  document.head.appendChild(style);
  const button = document.createElement('button');
  button.id = 'valley-btn';
  button.textContent = '🌿 Valley systems (V)';
  document.body.appendChild(button);
  const panel = document.createElement('section');
  panel.id = 'valley-panel';
  panel.hidden = true;
  document.body.appendChild(panel);

  function esc(text){
    return String(text).replace(/[&<>"]/g,
      ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  }
  function card(title, sub, actions){
    return '<div class="card"><b>' + esc(title) + '</b>' +
      '<small>' + esc(sub) + '</small>' + actions + '</div>';
  }
  function action(label, fn, arg, disabled){
    return '<button data-fn="' + fn + '" data-arg="' + esc(arg) + '"' +
      (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
  }
  function render(){
    const v = systems.valleyState();
    const sum = systems.valleySummary();
    const soil = systems.soilLevel();
    let html = '<button id="valley-close">✕ Close</button>';
    html += '<h2>The Valley Systems</h2>';
    html += '<p>Six ways the valley grows beyond the terraces. ' +
      'Everything here is real: plant, deposit, compost, jar, ' +
      'run errands and earn ribbons.</p>';
    html += '<div class="summary">';
    html += '<span class="chip">🪴 Greenhouse ready: ' +
      sum.greenhouseReady + ' / 6</span>';
    html += '<span class="chip">🌰 Seed bank: ' + sum.seedBankHeld +
      ' (' + esc(sum.seedBankTier) + ')</span>';
    html += '<span class="chip">🪱 Soil: ' + esc(sum.soil) +
      ' · ' + sum.soilHealth + '</span>';
    html += '<span class="chip">🍯 Preserves: ' + sum.preserves + '</span>';
    html += '<span class="chip">📋 Errands today: ' + sum.errands + '</span>';
    html += '<span class="chip">🎀 Ribbons: ' + sum.ribbons + '</span>';
    html += '<span class="chip">💧 Irrigation: ' +
      (sum.irrigation ? 'installed' : 'not yet') + '</span>';
    html += '<span class="chip">🪟 Cold frames: ' + sum.coldFrames + ' / 4</span>';
    html += '</div>';

    html += '<h3>🪴 The Greenhouse — off-season beds</h3>';
    html += '<p>Six glass beds grow in any season. Water daily, ' +
      'or install irrigation and never think about it again.</p>';
    html += '<div class="grid">';
    v.greenhouse.forEach((bed, i) => {
      if(!bed.crop){
        const options = systems.GREENHOUSE_CROPS.map(crop =>
          action(crop.emoji + ' ' + crop.name.split(' ')[1] +
            ' · ' + crop.seed + 'G', 'gh-plant', i + ':' + crop.id,
            S.gold < crop.seed)).join('');
        html += card('Bed ' + (i + 1) + ' — empty',
          'Choose a glasshouse crop', options);
      } else {
        const crop = systems.GREENHOUSE_CROPS.find(c => c.id === bed.crop);
        const ready = crop && bed.grow >= crop.days;
        html += card(crop.emoji + ' ' + crop.name,
          ready ? 'Ready to harvest · ' + crop.sell + 'G'
                : 'Growing · day ' + Math.floor(bed.grow) +
                  ' of ' + crop.days + (bed.watered ? ' · watered' : ' · dry'),
          action('💧 Water', 'gh-water', i, bed.watered) +
          action('🧺 Harvest', 'gh-harvest', i, !ready));
      }
    });
    html += '</div>';
    html += '<p>' + action(
      v.irrigation ? '💧 Irrigation installed'
                   : '💧 Install irrigation · 650G',
      'irrigation', '', v.irrigation || S.gold < 650) +
      action('🪟 Buy cold frame · 220G', 'coldframe', '',
        v.coldFrames >= 4 || S.gold < 220) + '</p>';

    html += '<h3>🌰 The Seed Bank — savings that sprout</h3>';
    html += '<p>Deposit surplus seed. Stacks of ten or more ' +
      'quietly multiply. Upgrade the vault for a better rate.</p>';
    html += '<div class="grid">';
    const bankIds = Object.keys(v.seedBank).filter(id => v.seedBank[id] > 0);
    if(!bankIds.length)
      html += card('The vault is empty', 'Deposit seed from your pouch', '');
    bankIds.forEach(id => {
      html += card(id + ' × ' + v.seedBank[id],
        'In the ' + sum.seedBankTier.toLowerCase(),
        action('Withdraw 5', 'bank-out', id, false));
    });
    Object.keys(S.seeds || {}).filter(id => S.seeds[id] >= 5)
      .slice(0, 6).forEach(id => {
        html += card('Pouch: ' + id + ' × ' + S.seeds[id],
          'Spare seed looking for a shelf',
          action('Deposit 5', 'bank-in', id, false));
      });
    html += '</div>';
    html += '<p>' + action('Upgrade the vault', 'bank-upgrade', '',
      v.seedBankTier >= 2) + '</p>';

    html += '<h3>🪱 Compost &amp; soil health</h3>';
    html += '<p>Current soil: <b>' + esc(soil.name) + '</b> (' +
      v.soilHealth + ') — growth ×' + soil.grow.toFixed(2) +
      ', quality +' + Math.round(soil.quality * 100) + '%. ' +
      'Bins cooking: ' + v.compost.length + ' / 3.</p>';
    html += '<div class="grid">';
    systems.COMPOST_RECIPES.forEach(recipe => {
      html += card(recipe.name,
        recipe.qty + ' × ' + recipe.input + ' · ' + recipe.days +
          ' days · boost ×' + recipe.boost.toFixed(2),
        action('Start bin', 'compost', recipe.id, v.compost.length >= 3));
    });
    html += '</div>';

    html += '<h3>🍯 Preserves Pantry — jar it, sell it dear</h3>';
    html += '<p>Preserves sell for double on festival days ' +
      'and half as much again on market days.</p>';
    html += '<div class="grid">';
    systems.PRESERVE_RECIPES.forEach(recipe => {
      const held = v.preserves[recipe.id] || 0;
      html += card(recipe.emoji + ' ' + recipe.name + ' × ' + held,
        recipe.qty + ' × ' + recipe.needs + ' · sells ' + recipe.sell + 'G',
        action('Jar one', 'preserve-make', recipe.id, false) +
        action('Sell one', 'preserve-sell', recipe.id, held <= 0));
    });
    html += '</div>';

    html += '<h3>📋 Valley Errands — today\'s board</h3>';
    html += '<div class="grid">';
    const board = systems.errandBoardRefresh();
    if(!board.length)
      html += card('Board cleared', 'The lane thanks you. Come back tomorrow.', '');
    board.forEach(id => {
      const errand = systems.ERRANDS.find(e => e.id === id);
      if(!errand) return;
      html += card(errand.who + ' asks',
        errand.text + ' · ' + errand.reward + 'G · +' +
          errand.hearts + ' heart',
        action('Done it', 'errand', id, false));
    });
    html += '</div>';

    html += '<h3>🎀 Almanac Trials — ribbons for the wall</h3>';
    html += '<div class="grid">';
    systems.TRIALS.forEach(trial => {
      const done = !!v.trials[trial.id];
      html += card(trial.ribbon + ' ' + trial.name,
        done ? 'Ribbon earned'
             : 'Goal ' + trial.goal + ' · ' + trial.metric,
        '');
    });
    html += '</div>';
    panel.innerHTML = html;
    const close = document.getElementById('valley-close');
    if(close) close.onclick = () => { panel.hidden = true; };
    panel.querySelectorAll('button[data-fn]').forEach(btn => {
      btn.onclick = () => handle(btn.dataset.fn, btn.dataset.arg);
    });
  }
  function handle(fn, arg){
    if(fn === 'gh-plant'){
      const [bed, crop] = arg.split(':');
      systems.greenhousePlant(Number(bed), crop);
    }
    if(fn === 'gh-water') systems.greenhouseWater(Number(arg));
    if(fn === 'gh-harvest') systems.greenhouseHarvest(Number(arg));
    if(fn === 'bank-in') systems.seedBankDeposit(arg, 5);
    if(fn === 'bank-out') systems.seedBankWithdraw(arg, 5);
    if(fn === 'bank-upgrade') systems.seedBankUpgrade();
    if(fn === 'compost') systems.compostStart(arg);
    if(fn === 'preserve-make') systems.preserveMake(arg);
    if(fn === 'preserve-sell') systems.preserveSell(arg);
    if(fn === 'errand') systems.errandComplete(arg);
    if(fn === 'irrigation') systems.irrigationInstall();
    if(fn === 'coldframe') systems.coldFrameBuy();
    if(typeof save === 'function') save();
    if(typeof refresh === 'function') refresh();
    render();
  }
  button.onclick = () => { panel.hidden = !panel.hidden; if(!panel.hidden) render(); };
  document.addEventListener('keydown', event => {
    if(event.key === 'v' || event.key === 'V'){
      panel.hidden = !panel.hidden;
      if(!panel.hidden) render();
    }
    if(event.key === 'Escape') panel.hidden = true;
  });
})();
// ---- end v37 Valley panel ----
