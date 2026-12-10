"use strict";
/*
 * Emberbrook Farm simulation. The Three.js scene maps saves and actions onto
 * the valley without storing camera or render state in the save game.
 * Systems: growing and quality, orders, 60 seasonal crops, 50 recipes,
 * 80 deeds, skill and tool tiers, 72 beds, weather, villagers, festivals,
 * fishing, animals, orchard, foraging, letters, audio, offline autosave.
 */
const $s=document.getElementById('status');
// ---------------- audio ----------------
/* v6 sound engine: everything synthesized, nothing sampled.
   A master chain with compression, generated-impulse reverb and a soft
   echo; instruments (pluck, marimba, bass, pad, bells, brushed noise);
   generative seasonal music — chord progressions, arpeggios, bass and
   pads that thin out at night and brighten on festival day; layered
   ambience (rain, wind, birdsong, crickets, frogs, the duck); and a
   full vocabulary of tactile, pitch-laddered interface sounds. */
let AC=null,muted=false,musicOn=true,ambOn=true,musT=0,mi=0,ambT=0,MASTER=null,VERB=null,ECHO=null,rainGain=null,windGain=null,hoverT=0,stepT=0;
function audio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}
 if(AC&&!MASTER){const comp=AC.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=6;comp.connect(AC.destination);
  MASTER=AC.createGain();MASTER.gain.value=.9;MASTER.connect(comp);
  const len=AC.sampleRate*1.9,imp=AC.createBuffer(2,len,AC.sampleRate);
  for(let ch=0;ch<2;ch++){const d=imp.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6)}
  VERB=AC.createConvolver();VERB.buffer=imp;const vg=AC.createGain();vg.gain.value=.5;VERB.connect(vg);vg.connect(MASTER);
  ECHO=AC.createDelay(1);ECHO.delayTime.value=.27;const fb=AC.createGain();fb.gain.value=.26;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;
  ECHO.connect(lp);lp.connect(fb);fb.connect(ECHO);const eg=AC.createGain();eg.gain.value=.32;ECHO.connect(eg);eg.connect(MASTER);
  const loopNoise=(fq,type)=>{const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);let last=0;
   for(let i=0;i<d.length;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=type==='pink'?last*3.2:w}
   const src=AC.createBufferSource();src.buffer=b;src.loop=true;const f=AC.createBiquadFilter();f.type=type==='pink'?'lowpass':'bandpass';f.frequency.value=fq;f.Q.value=.6;
   const g=AC.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(MASTER);src.start();return g};
  rainGain=loopNoise(1400,'white');windGain=loopNoise(420,'pink');
  const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=.07;lg.gain.value=.012;lfo.connect(lg);lg.connect(windGain.gain);lfo.start()}
 if(AC&&AC.state==='suspended')AC.resume();return AC}
function out(verb,echo){const g=AC.createGain();g.connect(MASTER);if(verb){const s=AC.createGain();s.gain.value=verb;g.connect(s);s.connect(VERB)}if(echo){const s=AC.createGain();s.gain.value=echo;g.connect(s);s.connect(ECHO)}return g}
function tone(f,d,type,v,slide,delay){if(muted||!audio())return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
 o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);
 g.gain.setValueAtTime(v||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(out(.25,.12));o.start(t);o.stop(t+d+.05)}
function noise(dur,v,fq,delay,type){if(muted||!audio())return;const t=AC.currentTime+(delay||0),len=Math.max(1,AC.sampleRate*dur),buf=AC.createBuffer(1,len,AC.sampleRate),ch=buf.getChannelData(0);
 for(let i=0;i<len;i++)ch[i]=Math.random()*2-1;const src=AC.createBufferSource();src.buffer=buf;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=fq||800;
 const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);src.connect(f);f.connect(g);g.connect(out(.15,0));src.start(t)}
// instruments ------------------------------------------------------------
function pluck(f,v,delay){if(muted||!audio())return;const t=AC.currentTime+(delay||0);
 for(const[mult,amp,dec]of[[1,1,.5],[2,.45,.3],[3,.18,.18],[4.2,.07,.1]]){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f*mult;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*amp,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+dec);o.connect(g);g.connect(out(.4,.22));o.start(t);o.stop(t+dec+.05)}}
function marimba(f,v,delay){if(muted||!audio())return;const t=AC.currentTime+(delay||0);
 for(const[mult,amp,dec]of[[1,1,.42],[3.9,.32,.16],[9.8,.08,.06]]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f*mult;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*amp,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+dec);o.connect(g);g.connect(out(.45,.2));o.start(t);o.stop(t+dec+.05)}
 noise(.03,v*.25,3200,delay,'bandpass')}
function bell(f,v,delay){if(muted||!audio())return;const t=AC.currentTime+(delay||0);
 for(const[mult,amp,dec]of[[1,1,1.5],[2.76,.4,.9],[5.4,.16,.5],[8.9,.05,.25]]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f*mult;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*amp,t+.003);g.gain.exponentialRampToValueAtTime(.0006,t+dec);o.connect(g);g.connect(out(.7,.3));o.start(t);o.stop(t+dec+.05)}}
function bass(f,v,delay,dur){if(muted||!audio())return;const t=AC.currentTime+(delay||0),o=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();
 o.type='sine';o.frequency.value=f;o2.type='triangle';o2.frequency.value=f;fl.type='lowpass';fl.frequency.setValueAtTime(700,t);fl.frequency.exponentialRampToValueAtTime(220,t+(dur||.5));
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+(dur||.5));
 o.connect(fl);o2.connect(fl);fl.connect(g);g.connect(out(.12,0));o.start(t);o2.start(t);o.stop(t+(dur||.5)+.05);o2.stop(t+(dur||.5)+.05)}
function pad(freqs,v,delay,dur){if(muted||!audio())return;const t=AC.currentTime+(delay||0),fl=AC.createBiquadFilter(),g=AC.createGain();
 fl.type='lowpass';fl.frequency.value=1150;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(dur||2)*.3);g.gain.setValueAtTime(v,t+(dur||2)*.7);g.gain.linearRampToValueAtTime(0,t+(dur||2));
 fl.connect(g);g.connect(out(.85,0));
 for(const f of freqs)for(const det of[-5,5]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;o.connect(fl);o.start(t);o.stop(t+(dur||2)+.05)}}
function coins(n,delay){for(let i=0;i<(n||5);i++){const f=1500+Math.random()*1400;tone(f,.07,'square',.028,0,(delay||0)+i*.045);tone(f*1.5,.1,'sine',.02,0,(delay||0)+i*.045+.02)}}
const PENT=[0,2,4,7,9,12,14,16,19,21,24];
function sfx(n,step){if(muted)return;
 if(n==='plant'){noise(.09,.05,900);pluck(392,.13,.02);pluck(587,.09,.1)}
 else if(n==='water'){noise(.42,.075,1500);for(let i=0;i<6;i++)tone(700+Math.random()*700,.09,'sine',.03,-320,i*.05)}
 else if(n==='hoe'){noise(.1,.09,420);bass(82,.16,0,.16);noise(.16,.035,2400,.03,'bandpass')}
 else if(n==='harvest'){const idx=Math.min(step||1,10),f=440*Math.pow(2,PENT[idx-1]/12);marimba(f,.17);marimba(f*1.5,.08,.055);noise(.07,.04,2600,0,'bandpass');if(step>=5)bell(f*2,.05,.08)}
 else if(n==='sparkle'){[1568,2093,2637,3136].forEach((f,i)=>bell(f,.07,i*.07))}
 else if(n==='coin'){coins(4);tone(988,.08,'square',.05);tone(1318,.16,'square',.05,0,.07)}
 else if(n==='order'){[523,659,784,1046].forEach((f,i)=>pluck(f,.15,i*.075));bell(1568,.08,.32);coins(7,.3)}
 else if(n==='fanfare'){[392,523,659,784,1046,1318].forEach((f,i)=>{pluck(f,.16,i*.09);bass(f/2,.1,i*.09,.4)});coins(10,.5);noise(.5,.03,5000,.2,'bandpass')}
 else if(n==='banner'){bell(1046,.07);bell(1568,.06,.12);pluck(784,.1,.05)}
 else if(n==='sleep'){[392,330,262,196].forEach((f,i)=>pad([f,f*1.5],.05,i*.34,1.1));tone(880,.5,'sine',.02,-120,1.5)}
 else if(n==='wake'){[262,330,392,523,659].forEach((f,i)=>pluck(f,.12,i*.09));for(let i=0;i<3;i++)tone(2100+i*300,.08,'sine',.03,420,.5+i*.13)}
 else if(n==='eat'){for(let i=0;i<3;i++){noise(.05,.06,700,i*.13);tone(240+i*40,.07,'square',.04,50,i*.13)}tone(520,.14,'sine',.05,140,.42)}
 else if(n==='cook'){noise(.7,.05,3400,0,'bandpass');for(let i=0;i<8;i++)noise(.05,.035,2400+Math.random()*1600,i*.08,'bandpass');bell(1318,.07,.68);pluck(784,.11,.66)}
 else if(n==='fish'){noise(.28,.1,900);tone(300,.2,'sine',.09,420,.05);[784,988,1175].forEach((f,i)=>marimba(f,.13,.18+i*.08));coins(5,.4)}
 else if(n==='splash'){noise(.3,.08,1100);tone(240,.16,'sine',.06,-90)}
 else if(n==='gift'){bell(1318,.07);bell(1760,.06,.1);pluck(659,.11,.04)}
 else if(n==='cluck'){[0,.09,.18].forEach((d,i)=>tone(880-i*140,.07,'square',.045,-360,d))}
 else if(n==='moo'){tone(196,.55,'sawtooth',.06,-49);tone(98,.55,'sine',.08,-24)}
 else if(n==='bark'){[0,.16].forEach(d=>{tone(320,.09,'square',.07,-140,d);noise(.06,.05,900,d)})}
 else if(n==='purr'){if(!audio())return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),am=AC.createOscillator(),ag=AC.createGain();
  o.type='sawtooth';o.frequency.value=52;am.frequency.value=23;ag.gain.value=.05;am.connect(ag);ag.connect(g.gain);g.gain.value=.055;
  const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=320;o.connect(fl);fl.connect(g);g.connect(out(.2,0));
  g.gain.setValueAtTime(.055,t);g.gain.linearRampToValueAtTime(0,t+1.1);o.start(t);am.start(t);o.stop(t+1.15);am.stop(t+1.15)}
 else if(n==='quack'){tone(340,.11,'sawtooth',.045,-170);tone(320,.1,'sawtooth',.04,-150,.16)}
 else if(n==='error'){tone(196,.16,'triangle',.07,-30);tone(185,.2,'triangle',.06,-24,.1)}
 else if(n==='click'){tone(740,.045,'triangle',.05);noise(.025,.02,3800,0,'bandpass')}
 else if(n==='press'){noise(.04,.045,900);tone(330,.06,'triangle',.055,-60)}
 else if(n==='tab'){noise(.16,.035,1800,0,'bandpass');pluck(587,.07,.02)}
 else if(n==='hover'){tone(1180,.03,'sine',.016)}
 else if(n==='step'){noise(.05,.028,520+Math.random()*240,0)}
 else if(n==='pop'){marimba(660+Math.random()*330,.09)}
 else if(n==='level'){[392,523,659,784,1046].forEach((f,i)=>{pluck(f,.15,i*.085);bell(f*2,.04,i*.085)});bass(131,.14,0,.7);coins(6,.42)}}
// generative seasonal music ----------------------------------------------
const SEASON_MUSIC=[
 {root:261.6,scale:[0,2,4,7,9],prog:[0,7,9,5],tempo:104},   // spring: C major
 {root:196.0,scale:[0,2,4,7,9],prog:[0,5,7,4],tempo:112},   // summer: G major
 {root:220.0,scale:[0,3,5,7,10],prog:[0,-4,3,-2],tempo:92}, // autumn: A minor
 {root:146.8,scale:[0,2,3,7,9],prog:[0,3,-2,5],tempo:80}];  // winter: D dorian
const ARP=[0,1,2,3,2,1,2,4,3,2,1,2,3,4,3,2],MOTIF=[4,3,2,3,4,-1,3,2,1,2,3,-1,2,1,0,-1];
function nf(root,semi){return root*Math.pow(2,semi/12)}
function music(dt){if(!AC||muted||!musicOn)return;musT-=dt;if(musT>0)return;
 const M=SEASON_MUSIC[S.season],night=S.time>=18.5||S.time<5.5,fest=S.day===10;
 const stepDur=60/(M.tempo*(night?.8:fest?1.12:1))/2;musT=stepDur;
 const bar=Math.floor(mi/8),st=mi%8,chord=M.prog[bar%4],sc=M.scale;
 const chordNotes=[0,sc[2],sc[3]].map(s=>nf(M.root,chord+s));
 if(st===0){pad(chordNotes.map(f=>f/2),night?.028:.042,0,stepDur*9);bass(nf(M.root,chord-12),night?.07:.105,0,stepDur*3.4)}
 if(st===4)bass(nf(M.root,chord-5),night?.05:.08,0,stepDur*2.6);
 if(st%2===1)noise(.035,fest?.03:.016,6200,0,'bandpass'); // brush
 if(fest&&(st===2||st===6))noise(.07,.05,1900,0,'bandpass'); // festival claps
 const density=night?.34:.72;
 if(Math.random()<density){const deg=ARP[mi%16]%sc.length,oct=mi%32<16?12:0;
  pluck(nf(M.root,chord+sc[deg]+oct),night?.045:.07)}
 if(bar%2===1&&st%2===0){const m=MOTIF[(bar*4+st/2)%16];if(m>=0)marimba(nf(M.root,chord+sc[m%sc.length]+12),night?.05:.085)}
 if(night&&Math.random()<.16)bell(nf(M.root,chord+sc[Math.floor(Math.random()*sc.length)]+24),.03);
 mi++}
// layered ambience ---------------------------------------------------------
function ambience(dt){if(!AC||muted||!ambOn)return;
 const rain=S.weather==='rain'?.05:S.weather==='storm'?.085:0,wind=S.weather==='windy'?.05:S.weather==='storm'?.06:.018;
 if(rainGain)rainGain.gain.setTargetAtTime(rain,AC.currentTime,1.2);
 if(windGain)windGain.gain.setTargetAtTime(wind,AC.currentTime,1.6);
 ambT-=dt;if(ambT>0)return;ambT=1.1+Math.random()*2.6;
 if(S.weather==='storm'&&Math.random()<.3){setTimeout(()=>{noise(1.1,.14,160);bass(48,.16,0,1.4)},500+Math.random()*900);return}
 if(S.time>6&&S.time<18&&S.weather!=='rain'&&S.weather!=='storm'&&Math.random()<.72){
  const base=1700+Math.random()*1100,chirps=2+Math.floor(Math.random()*4);
  for(let i=0;i<chirps;i++)tone(base+Math.random()*500,.09,'sine',.026,380,i*.16);return}
 if(S.time>=18||S.time<5.5){for(let i=0;i<3;i++)tone(4250+Math.random()*250,.05,'sine',.013,0,i*.32);
  if(Math.random()<.3)tone(150,.22,'sine',.05,-40,.5); // frog
  if(Math.random()<.14)tone(740,.34,'sine',.022,-260,.8);return} // owl
 if(Math.random()<.1)sfx('quack')}
// ---------------- data ----------------
const SEASONS=['Spring','Summer','Autumn','Winter'];
const CROPS=[
 {id:'pea',name:'Pea',season:0,seed:8,sell:20,days:3,emoji:'🫛',col:'#7ec850',leaf:'#4e9a3e'},
 {id:'strawberry',name:'Strawberry',season:0,seed:12,sell:34,days:4,emoji:'🍓',col:'#e63950',leaf:'#3e8e4f'},
 {id:'turnip',name:'Turnip',season:0,seed:6,sell:16,days:2,emoji:'🧅',col:'#f5f0dc',leaf:'#58a34c'},
 {id:'tomato',name:'Tomato',season:1,seed:14,sell:38,days:4,emoji:'🍅',col:'#e23b2e',leaf:'#2e7d32'},
 {id:'melon',name:'Melon',season:1,seed:18,sell:55,days:5,emoji:'🍈',col:'#a8d86e',leaf:'#2e7d32'},
 {id:'corn',name:'Corn',season:1,seed:16,sell:44,days:5,emoji:'🌽',col:'#ffd94d',leaf:'#5da244'},
 {id:'wheat',name:'Wheat',season:2,seed:5,sell:14,days:3,emoji:'🌾',col:'#e8c15a',leaf:'#b8860b'},
 {id:'pumpkin',name:'Pumpkin',season:2,seed:14,sell:44,days:4,emoji:'🎃',col:'#f28c28',leaf:'#4e8c3a'},
 {id:'grape',name:'Grape',season:2,seed:20,sell:58,days:5,emoji:'🍇',col:'#8e44ad',leaf:'#3a7d44'},
 {id:'potato',name:'Potato',season:3,seed:8,sell:22,days:3,emoji:'🥔',col:'#c9a06a',leaf:'#4a7d5a'},
 {id:'cabbage',name:'Cabbage',season:3,seed:10,sell:26,days:4,emoji:'🥬',col:'#9ccc65',leaf:'#558b2f'},
 {id:'frostberry',name:'Frostberry',season:3,seed:20,sell:62,days:5,emoji:'🫐',col:'#5b7fd9',leaf:'#3a6ea5'},
 {id:'carrot',name:'Carrot',season:0,seed:7,sell:19,days:3,emoji:'🥕',col:'#f28c28',leaf:'#4e9a3e'},
 {id:'lettuce',name:'Lettuce',season:0,seed:6,sell:17,days:2,emoji:'🥬',col:'#9ccc65',leaf:'#58a34c'},
 {id:'tulip',name:'Tulip',season:0,seed:15,sell:42,days:4,emoji:'🌷',col:'#e88bb0',leaf:'#3e8e4f'},
 {id:'pepper',name:'Pepper',season:1,seed:13,sell:36,days:4,emoji:'🫑',col:'#3e9a4e',leaf:'#2e7d32'},
 {id:'eggplant',name:'Eggplant',season:1,seed:15,sell:41,days:4,emoji:'🍆',col:'#7b4a9e',leaf:'#3a7d44'},
 {id:'peach',name:'Peach',season:1,seed:22,sell:64,days:6,emoji:'🍑',col:'#f6a97c',leaf:'#4e8c3a'},
 {id:'garliccrop',name:'Garlic',season:2,seed:9,sell:25,days:3,emoji:'🧄',col:'#f5f0dc',leaf:'#7a9a4e'},
 {id:'pear',name:'Pear',season:2,seed:17,sell:50,days:5,emoji:'🍐',col:'#c9d66a',leaf:'#4e8c3a'},
 {id:'chestnut',name:'Chestnut',season:2,seed:12,sell:34,days:4,emoji:'🌰',col:'#8a5a34',leaf:'#6d7d2e'},
 {id:'broccoli',name:'Broccoli',season:3,seed:11,sell:30,days:4,emoji:'🥦',col:'#3e8e4f',leaf:'#2f6530'},
 {id:'beet',name:'Beet',season:3,seed:9,sell:24,days:3,emoji:'🫜',col:'#b03a5e',leaf:'#4a7d5a'},
 {id:'kale',name:'Kale',season:3,seed:7,sell:20,days:3,emoji:'🥬',col:'#2f7d4a',leaf:'#256b3a'},
 {id:'asparagus',name:'Asparagus',season:0,seed:14,sell:40,days:4,emoji:'🌿',col:'#7ec850',leaf:'#4e8c3a'},
 {id:'radish',name:'Radish',season:0,seed:5,sell:14,days:2,emoji:'🫜',col:'#e88bb0',leaf:'#4e8c3a'},
 {id:'spinach',name:'Spinach',season:0,seed:7,sell:20,days:3,emoji:'🥬',col:'#3e8e4f',leaf:'#4e8c3a'},
 {id:'daffodil',name:'Daffodil',season:0,seed:13,sell:38,days:4,emoji:'🌼',col:'#ffd94d',leaf:'#4e8c3a'},
 {id:'rhubarb',name:'Rhubarb',season:0,seed:11,sell:32,days:4,emoji:'🌱',col:'#c9533c',leaf:'#4e8c3a'},
 {id:'mint',name:'Mint',season:0,seed:8,sell:24,days:3,emoji:'🌿',col:'#58c98a',leaf:'#4e8c3a'},
 {id:'zucchini',name:'Zucchini',season:1,seed:10,sell:29,days:3,emoji:'🥒',col:'#4e9a3e',leaf:'#4e8c3a'},
 {id:'cucumber',name:'Cucumber',season:1,seed:9,sell:26,days:3,emoji:'🥒',col:'#7ec850',leaf:'#4e8c3a'},
 {id:'blueberry',name:'Blueberry',season:1,seed:19,sell:56,days:5,emoji:'🫐',col:'#5b7fd9',leaf:'#4e8c3a'},
 {id:'raspberry',name:'Raspberry',season:1,seed:18,sell:53,days:5,emoji:'🍓',col:'#d94a6a',leaf:'#4e8c3a'},
 {id:'sunflower',name:'Sunflower',season:1,seed:16,sell:48,days:5,emoji:'🌻',col:'#f2b705',leaf:'#4e8c3a'},
 {id:'basil',name:'Basil',season:1,seed:8,sell:23,days:3,emoji:'🌿',col:'#3e9a4e',leaf:'#4e8c3a'},
 {id:'squash',name:'Squash',season:2,seed:13,sell:38,days:4,emoji:'🎃',col:'#e8a33d',leaf:'#4e8c3a'},
 {id:'leek',name:'Leek',season:2,seed:10,sell:28,days:3,emoji:'🧅',col:'#9ccc65',leaf:'#4e8c3a'},
 {id:'cranberry',name:'Cranberry',season:2,seed:18,sell:54,days:5,emoji:'🍒',col:'#c92a3c',leaf:'#4e8c3a'},
 {id:'hazelnut',name:'Hazelnut',season:2,seed:15,sell:45,days:5,emoji:'🌰',col:'#a9743f',leaf:'#4e8c3a'},
 {id:'sage',name:'Sage',season:2,seed:9,sell:27,days:3,emoji:'🌿',col:'#8aa88a',leaf:'#4e8c3a'},
 {id:'parsnip',name:'Parsnip',season:2,seed:8,sell:23,days:3,emoji:'🥕',col:'#e8dcc0',leaf:'#4e8c3a'},
 {id:'onion',name:'Onion',season:3,seed:7,sell:20,days:3,emoji:'🧅',col:'#e8c9a8',leaf:'#4e8c3a'},
 {id:'garlicwinter',name:'Winter garlic',season:3,seed:10,sell:29,days:4,emoji:'🧄',col:'#f5f0dc',leaf:'#4e8c3a'},
 {id:'snowpea',name:'Snow pea',season:3,seed:12,sell:35,days:4,emoji:'🫛',col:'#a8d86e',leaf:'#4e8c3a'},
 {id:'hollyberry',name:'Holly berry',season:3,seed:21,sell:64,days:6,emoji:'🍒',col:'#c92a3c',leaf:'#4e8c3a'},
 {id:'pinecone',name:'Pinecone',season:3,seed:9,sell:26,days:3,emoji:'🌲',col:'#7a5a34',leaf:'#4e8c3a'},
 {id:'wintermelon',name:'Winter melon',season:3,seed:20,sell:60,days:6,emoji:'🍈',col:'#cfe8c9',leaf:'#4e8c3a'},
 {id:'chive',name:'Chive',season:0,seed:6,sell:17,days:2,emoji:'🌿',col:'#58a34c',leaf:'#4e8c3a'},
 {id:'sorrel',name:'Sorrel',season:0,seed:8,sell:23,days:3,emoji:'🍃',col:'#7ec850',leaf:'#4e8c3a'},
 {id:'violet',name:'Violet',season:0,seed:14,sell:41,days:4,emoji:'🪻',col:'#8e6ad9',leaf:'#4e8c3a'},
 {id:'okra',name:'Okra',season:1,seed:11,sell:31,days:3,emoji:'🌿',col:'#4e9a3e',leaf:'#4e8c3a'},
 {id:'fig',name:'Fig',season:1,seed:21,sell:63,days:6,emoji:'🫐',col:'#7b4a9e',leaf:'#4e8c3a'},
 {id:'thyme',name:'Thyme',season:1,seed:7,sell:21,days:3,emoji:'🌿',col:'#8aa88a',leaf:'#4e8c3a'},
 {id:'quince',name:'Quince',season:2,seed:17,sell:50,days:5,emoji:'🍐',col:'#e8c15a',leaf:'#4e8c3a'},
 {id:'medlar',name:'Medlar',season:2,seed:16,sell:47,days:5,emoji:'🍎',col:'#a9743f',leaf:'#4e8c3a'},
 {id:'rosemary',name:'Rosemary',season:2,seed:8,sell:24,days:3,emoji:'🌿',col:'#5a8a6a',leaf:'#4e8c3a'},
 {id:'salsify',name:'Salsify',season:3,seed:10,sell:28,days:4,emoji:'🥕',col:'#e8dcc0',leaf:'#4e8c3a'},
 {id:'cranberrywinter',name:'Winter cranberry',season:3,seed:19,sell:57,days:5,emoji:'🍒',col:'#b03a5e',leaf:'#4e8c3a'},
 {id:'juniper',name:'Juniper',season:3,seed:13,sell:38,days:4,emoji:'🌲',col:'#3a6ea5',leaf:'#4e8c3a'}];
const CROP={};CROPS.forEach(c=>CROP[c.id]=c);
// 12 tools x 3 tiers (wood -> brass -> embersteel); every tier
// lightens work: stamina costs fall as your kit improves.
const TOOLS=[['hoe','⛏️','Hoe'],['spade','🪏','Spade'],['can','💧','Watering can'],['sickle','🌾','Sickle'],
 ['basket','🧺','Basket'],['shears','✂️','Shears'],['fork','🍴','Pitchfork'],['rake','🧹','Rake'],
 ['axe','🪓','Axe'],['rod','🎣','Fishing rod'],['gloves','🧤','Gloves'],['boots','🥾','Boots']];
function toolTiers(){return Object.values(S.toolLv||{}).reduce((a,b)=>a+b,0)}
const WEATHERS={sunny:{n:'Sunny',e:'☀️',grow:1},cloudy:{n:'Cloudy',e:'⛅',grow:.9},windy:{n:'Windy',e:'🍃',grow:1},rain:{n:'Rain',e:'🌧️',grow:1.25},storm:{n:'Storm',e:'⛈️',grow:1.35},snow:{n:'Snow',e:'❄️',grow:.6}};
function rollWeather(season){const r=Math.random();if(season===3)return r<.35?'snow':r<.5?'cloudy':r<.6?'windy':'sunny';if(season===1)return r<.18?'storm':r<.42?'rain':r<.6?'cloudy':'sunny';if(season===0)return r<.3?'rain':r<.5?'cloudy':r<.6?'windy':'sunny';return r<.2?'rain':r<.45?'cloudy':r<.55?'windy':'sunny'}
const EXPAND=[{cols:6,rows:4,cost:0},{cols:8,rows:5,cost:400},{cols:10,rows:6,cost:900},{cols:12,rows:6,cost:1600}];
const GOAL=5000;
const ORDER_SLOTS=5;
// ---- v4: the skill shop. Gold buys know-how, three levels deep. ----
const SKILLS=[
 {id:'boots',e:'🥾',name:'Swift Boots',desc:'Walk 25% faster / level',cost:[120,300,650]},
 {id:'thumb',e:'🌿',name:'Green Thumb',desc:'Grow 15% faster / level',cost:[150,380,800]},
 {id:'lucky',e:'🍀',name:'Lucky Charm',desc:'Finer quality, more ✨',cost:[200,500,1000]},
 {id:'back',e:'💪',name:'Strong Back',desc:'+25 energy / level',cost:[120,320,700]},
 {id:'tongue',e:'🗣️',name:"Merchant's Tongue",desc:'Sell 10% dearer / level',cost:[180,450,950]},
 {id:'hands',e:'🧺',name:'Harvest Hands',desc:'12% double harvest / level',cost:[220,550,1100]},
 {id:'rainfriend',e:'🌦️',name:'Rain Friend',desc:'Watering may feed too',cost:[140,360,750]},
 {id:'soil',e:'🪱',name:'Soil Whisperer',desc:'Beds stay fed longer',cost:[160,400,850]},
 {id:'beefriend',e:'🐝',name:'Bee Friend',desc:'Hives give richer honey',cost:[170,420,900]},
 {id:'angler',e:'🎣',name:'Patient Angler',desc:'Fish bite dearer',cost:[130,340,720]},
 {id:'cook',e:'👩‍🍳',name:'Hearth Cook',desc:'Dishes sell 12% dearer',cost:[190,480,980]},
 {id:'heart',e:'💛',name:'Warm Heart',desc:'Hearts grow faster',cost:[150,390,820]}];
const ACH=[
 {id:'first',e:'🌱',name:'First harvest',test:()=>S.totalHarvest>=1,reward:20},
 {id:'orders10',e:'📋',name:'Ten orders',test:()=>S.ordersDone>=10,reward:120},
 {id:'earn1000',e:'🪙',name:'1,000 earned',test:()=>S.totalEarned>=1000,reward:100},
 {id:'expand',e:'🗺️',name:'Bigger fields',test:()=>S.expand>=1,reward:80},
 {id:'skills5',e:'🎓',name:'Five skills',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=5,reward:150},
 {id:'rancher',e:'🐔',name:'Full yard',test:()=>(S.chickens||0)+(S.cows||0)>=4,reward:120},
 {id:'neighbourly',e:'💛',name:'Good neighbour',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=8,reward:150},
 {id:'forager',e:'🧺',name:'Valley forager',test:()=>(S.forageTotal||0)>=15,reward:130},
 {id:'beekeeper',e:'🐝',name:'Beekeeper',test:()=>(S.hives||0)>=2,reward:110},
 {id:'orchard',e:'🍎',name:'Orchard keeper',test:()=>(S.trees||0)>=3,reward:140},
 {id:'pepper',e:'🐶',name:'Pepper’s person',test:()=>!!S.dog,reward:60},
 {id:'harvest50',e:'🧺',name:'Fifty picked',test:()=>S.totalHarvest>=50,reward:100},
 {id:'harvest200',e:'🚜',name:'Two hundred',test:()=>S.totalHarvest>=200,reward:250},
 {id:'orders25',e:'📬',name:'Twenty-five orders',test:()=>S.ordersDone>=25,reward:200},
 {id:'earn3000',e:'💰',name:'3,000 earned',test:()=>S.totalEarned>=3000,reward:180},
 {id:'skills10',e:'📚',name:'Ten skills',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=10,reward:220},
 {id:'almanac12',e:'🌿',name:'Half the almanac',test:()=>Object.keys(S.seenCrops||{}).length>=12,reward:150},
 {id:'almanac24',e:'🌳',name:'Full almanac',test:()=>Object.keys(S.seenCrops||{}).length>=24,reward:400},
 {id:'expand2',e:'🏔️',name:'Terrace master',test:()=>S.expand>=2,reward:160},
 {id:'harvest500',e:'🌾',name:'Five hundred',test:()=>S.totalHarvest>=500,reward:500},
 {id:'orders50',e:'🏅',name:'Fifty orders',test:()=>S.ordersDone>=50,reward:400},
 {id:'forage50',e:'🍄',name:'Deep forager',test:()=> (S.forageTotal||0)>=50,reward:250},
 {id:'yard9',e:'🐄',name:'Nine in the yard',test:()=>(S.chickens||0)+(S.cows||0)>=9,reward:200},
 {id:'hearts20',e:'💖',name:'Valley beloved',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=20,reward:300},
 {id:'skills21',e:'👑',name:'Every skill',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=21,reward:600},
 {id:'can3',e:'💧',name:'Brass can',test:()=>S.can>=3,reward:120},
 {id:'sprinkler',e:'🚿',name:'Self-watering',test:()=>!!S.sprinkler,reward:150},
 {id:'scarecrow',e:'🎃',name:'Crow diplomacy',test:()=>!!S.scarecrow,reward:80},
 {id:'hives3',e:'🍯',name:'Three hives',test:()=>(S.hives||0)>=3,reward:180},
 {id:'earn4500',e:'🪙',name:'4,500 earned',test:()=>S.totalEarned>=4500,reward:250},
 {id:'year2',e:'📅',name:'Second spring',test:()=>S.year>=2,reward:300},
 {id:'harv10',e:'🌾',name:'Harvest 10',test:()=>S.totalHarvest>=10,reward:42},
 {id:'harv25',e:'🌾',name:'Harvest 25',test:()=>S.totalHarvest>=25,reward:46},
 {id:'harv75',e:'🌾',name:'Harvest 75',test:()=>S.totalHarvest>=75,reward:58},
 {id:'harv100',e:'🌾',name:'Harvest 100',test:()=>S.totalHarvest>=100,reward:65},
 {id:'harv150',e:'🌾',name:'Harvest 150',test:()=>S.totalHarvest>=150,reward:77},
 {id:'harv300',e:'🌾',name:'Harvest 300',test:()=>S.totalHarvest>=300,reward:115},
 {id:'harv750',e:'🌾',name:'Harvest 750',test:()=>S.totalHarvest>=750,reward:227},
 {id:'harv1000',e:'🌾',name:'Harvest 1000',test:()=>S.totalHarvest>=1000,reward:290},
 {id:'ord5',e:'📋',name:'Orders 5',test:()=>S.ordersDone>=5,reward:60},
 {id:'ord15',e:'📋',name:'Orders 15',test:()=>S.ordersDone>=15,reward:80},
 {id:'ord35',e:'📋',name:'Orders 35',test:()=>S.ordersDone>=35,reward:120},
 {id:'ord75',e:'📋',name:'Orders 75',test:()=>S.ordersDone>=75,reward:200},
 {id:'ord100',e:'📋',name:'Orders 100',test:()=>S.ordersDone>=100,reward:250},
 {id:'earn500',e:'🪙',name:'Earned 500',test:()=>S.totalEarned>=500,reward:85},
 {id:'earn2000',e:'🪙',name:'Earned 2000',test:()=>S.totalEarned>=2000,reward:160},
 {id:'earn4000',e:'🪙',name:'Earned 4000',test:()=>S.totalEarned>=4000,reward:260},
 {id:'for5',e:'🧺',name:'Forage 5',test:()=>(S.forageTotal||0)>=5,reward:45},
 {id:'for30',e:'🧺',name:'Forage 30',test:()=>(S.forageTotal||0)>=30,reward:70},
 {id:'for75',e:'🧺',name:'Forage 75',test:()=>(S.forageTotal||0)>=75,reward:115},
 {id:'for100',e:'🧺',name:'Forage 100',test:()=>(S.forageTotal||0)>=100,reward:140},
 {id:'heart4',e:'💛',name:'Hearts 4',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=4,reward:70},
 {id:'heart12',e:'💛',name:'Hearts 12',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=12,reward:110},
 {id:'heart16',e:'💛',name:'Hearts 16',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=16,reward:130},
 {id:'heart24',e:'💛',name:'Hearts 24',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=24,reward:170},
 {id:'heart28',e:'💛',name:'Hearts 28',test:()=>VILLAGERS.reduce((a,v)=>a+((S.villagers||{})[v.id]?.hearts||0),0)+(S.martaHearts||0)>=28,reward:190},
 {id:'skill3',e:'🎓',name:'Skills 3',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=3,reward:74},
 {id:'skill7',e:'🎓',name:'Skills 7',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=7,reward:106},
 {id:'skill14',e:'🎓',name:'Skills 14',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=14,reward:162},
 {id:'skill18',e:'🎓',name:'Skills 18',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=18,reward:194},
 {id:'alm6',e:'🌿',name:'Almanac 6',test:()=>Object.keys(S.seenCrops||{}).length>=6,reward:84},
 {id:'alm18',e:'🌿',name:'Almanac 18',test:()=>Object.keys(S.seenCrops||{}).length>=18,reward:132},
 {id:'alm36',e:'🌿',name:'Almanac 36',test:()=>Object.keys(S.seenCrops||{}).length>=36,reward:204},
 {id:'alm48',e:'🌿',name:'Almanac 48',test:()=>Object.keys(S.seenCrops||{}).length>=48,reward:252},
 {id:'harvx20',e:'🌾',name:'Harvest 20',test:()=>S.totalHarvest>=20,reward:66},
 {id:'harvx60',e:'🌾',name:'Harvest 60',test:()=>S.totalHarvest>=60,reward:80},
 {id:'harvx125',e:'🌾',name:'Harvest 125',test:()=>S.totalHarvest>=125,reward:101},
 {id:'harvx250',e:'🌾',name:'Harvest 250',test:()=>S.totalHarvest>=250,reward:143},
 {id:'harvx400',e:'🌾',name:'Harvest 400',test:()=>S.totalHarvest>=400,reward:193},
 {id:'harvx600',e:'🌾',name:'Harvest 600',test:()=>S.totalHarvest>=600,reward:260},
 {id:'harvx900',e:'🌾',name:'Harvest 900',test:()=>S.totalHarvest>=900,reward:360},
 {id:'harvx1500',e:'🌾',name:'Harvest 1500',test:()=>S.totalHarvest>=1500,reward:560},
 {id:'ordx20',e:'📋',name:'Orders 20',test:()=>S.ordersDone>=20,reward:120},
 {id:'ordx60',e:'📋',name:'Orders 60',test:()=>S.ordersDone>=60,reward:200},
 {id:'ordx150',e:'📋',name:'Orders 150',test:()=>S.ordersDone>=150,reward:380},
 {id:'almx24',e:'🌳',name:'Almanac 24',test:()=>Object.keys(S.seenCrops||{}).length>=24,reward:220},
 {id:'almx60',e:'🌳',name:'Almanac 60',test:()=>Object.keys(S.seenCrops||{}).length>=60,reward:400},
 {id:'skillx24',e:'🎓',name:'Skills 24',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=24,reward:340},
 {id:'skillx36',e:'🎓',name:'Skills 36',test:()=>Object.values(S.skills||{}).reduce((a,b)=>a+b,0)>=36,reward:460},
 {id:'legend',e:'🏆',name:'Farm Legend',test:()=>S.totalEarned>=GOAL,reward:0}];
// ---- v5: the kitchen, the neighbour, the festival ----
const RECIPES=[
 {id:'jam',e:'🍓',name:'Strawberry jam',a:'strawberry',b:'pea',sell:95,energy:35},
 {id:'salsa',e:'🍅',name:'Garden salsa',a:'tomato',b:'corn',sell:150,energy:40},
 {id:'pie',e:'🎃',name:'Pumpkin pie',a:'pumpkin',b:'wheat',sell:185,energy:50},
 {id:'stew',e:'🍲',name:'Frostberry stew',a:'frostberry',b:'potato',sell:230,energy:60},
 {id:'omelette',e:'🍳',name:'Valley omelette',a:'egg',b:'tomato',sell:120,energy:45},
 {id:'custard',e:'🍮',name:'Emberbrook custard',a:'egg',b:'milk',sell:175,energy:55},
 {id:'pickles',e:'🫙',name:'Valley pickles',a:'turnip',b:'garlic',sell:110,energy:30},
 {id:'risotto',e:'🍄',name:'Mushroom risotto',a:'mushroom',b:'wheat',sell:160,energy:55},
 {id:'honeycake',e:'🍰',name:'Honey cake',a:'honey',b:'wheat',sell:170,energy:50},
 {id:'applepie',e:'🥧',name:'Orchard apple pie',a:'apple',b:'wheat',sell:210,energy:55},
 {id:'soup',e:'🥣',name:'Carrot soup',a:'carrot',b:'potato',sell:105,energy:40},
 {id:'salad',e:'🥗',name:'Spring salad',a:'lettuce',b:'pea',sell:90,energy:30},
 {id:'ratatouille',e:'🍲',name:'Valley ratatouille',a:'eggplant',b:'pepper',sell:165,energy:50},
 {id:'peachjam',e:'🍑',name:'Peach preserves',a:'peach',b:'honey',sell:205,energy:45},
 {id:'pearcrumble',e:'🍐',name:'Pear crumble',a:'pear',b:'wheat',sell:175,energy:50},
 {id:'winterpot',e:'🥘',name:'Winter hotpot',a:'broccoli',b:'beet',sell:130,energy:45},
 {id:'tuliptea',e:'🍵',name:'Tulip tea',a:'tulip',b:'honey',sell:150,energy:35},
 {id:'cornbread',e:'🍞',name:'Cornbread',a:'corn',b:'egg',sell:135,energy:45},
 {id:'melonsorbet',e:'🍧',name:'Melon sorbet',a:'melon',b:'berry',sell:160,energy:35},
 {id:'grapejelly',e:'🍇',name:'Grape jelly',a:'grape',b:'apple',sell:180,energy:40},
 {id:'chestnutroast',e:'🌰',name:'Roast chestnuts',a:'chestnut',b:'honey',sell:145,energy:40},
 {id:'kalechips',e:'🥬',name:'Kale crisps',a:'kale',b:'garliccrop',sell:95,energy:30},
 {id:'beetsoup',e:'🍲',name:'Beetroot soup',a:'beet',b:'cabbage',sell:125,energy:45},
 {id:'frosttart',e:'🫐',name:'Frostberry tart',a:'frostberry',b:'wheat',sell:220,energy:50},
 {id:'pearsalad',e:'🍐',name:'Pear & kale salad',a:'pear',b:'kale',sell:140,energy:35},
 {id:'pepperjam',e:'🫑',name:'Pepper jam',a:'pepper',b:'tomato',sell:155,energy:40},
 {id:'carrotcake',e:'🥕',name:'Carrot cake',a:'carrot',b:'egg',sell:165,energy:50},
 {id:'turnipmash',e:'🧅',name:'Turnip mash',a:'turnip',b:'milk',sell:110,energy:45},
 {id:'trufflepie',e:'🍄',name:'Truffle pie',a:'truffle',b:'wheat',sell:240,energy:60},
 {id:'shellchowder',e:'🐚',name:'Pond chowder',a:'shell',b:'potato',sell:135,energy:50},
 {id:'asparagustart',e:'🌿',name:'Asparagus tart',a:'asparagus',b:'egg',sell:160,energy:45},
 {id:'berrybowl',e:'🫐',name:'Berry bowl',a:'blueberry',b:'raspberry',sell:190,energy:40},
 {id:'sunflowerseeds',e:'🌻',name:'Toasted sunflower',a:'sunflower',b:'honey',sell:150,energy:35},
 {id:'cranberrysauce',e:'🍒',name:'Cranberry sauce',a:'cranberry',b:'apple',sell:175,energy:40},
 {id:'leeksoup',e:'🍲',name:'Leek & potato soup',a:'leek',b:'potato',sell:130,energy:50},
 {id:'hazelnutspread',e:'🌰',name:'Hazelnut spread',a:'hazelnut',b:'milk',sell:195,energy:45},
 {id:'minttea',e:'🍵',name:'Mint tea',a:'mint',b:'honey',sell:120,energy:30},
 {id:'zucchinibread',e:'🍞',name:'Zucchini bread',a:'zucchini',b:'wheat',sell:145,energy:45},
 {id:'hollypudding',e:'🍮',name:'Holly pudding',a:'hollyberry',b:'egg',sell:225,energy:55},
 {id:'woolsweater',e:'🧶',name:'Valley sweater',a:'wool',b:'wool',sell:260,energy:10},
 {id:'figjam',e:'🫐',name:'Fig jam',a:'fig',b:'honey',sell:215,energy:40},
 {id:'quincejelly',e:'🍐',name:'Quince jelly',a:'quince',b:'apple',sell:200,energy:40},
 {id:'violetsyrup',e:'🪻',name:'Violet syrup',a:'violet',b:'honey',sell:185,energy:35},
 {id:'okragrill',e:'🌿',name:'Grilled okra',a:'okra',b:'pepper',sell:150,energy:40},
 {id:'chiveomelette',e:'🍳',name:'Chive omelette',a:'chive',b:'egg',sell:140,energy:45},
 {id:'sorrelsoup',e:'🥣',name:'Sorrel soup',a:'sorrel',b:'potato',sell:135,energy:45},
 {id:'medlartart',e:'🍎',name:'Medlar tart',a:'medlar',b:'wheat',sell:205,energy:50},
 {id:'juniperstew',e:'🍲',name:'Juniper stew',a:'juniper',b:'beet',sell:175,energy:55},
 {id:'cheeseboard',e:'🧀',name:'Valley cheese board',a:'cheese',b:'grape',sell:240,energy:45},
 {id:'alpacawool',e:'🧣',name:'Alpaca scarf',a:'wool',b:'cheese',sell:280,energy:10}];
const ING={egg:{e:'🥚',name:'Egg',sell:20},milk:{e:'🥛',name:'Milk',sell:50},honey:{e:'🍯',name:'Valley honey',sell:45},apple:{e:'🍎',name:'Orchard apple',sell:70},
 garlic:{e:'🧄',name:'Wild garlic',sell:18},berry:{e:'🫐',name:'Hedgerow berries',sell:28},
 mushroom:{e:'🍄',name:'Field mushrooms',sell:34},truffle:{e:'🌰',name:'Winter truffle',sell:60},
 herb:{e:'🌿',name:'Valley herbs',sell:15},shell:{e:'🐚',name:'Pond shells',sell:22},
 wool:{e:'🧶',name:'Sheep wool',sell:55},cheese:{e:'🧀',name:'Goat cheese',sell:85}};
// ---- v11: a festival for every season ----
const FESTIVALS=[
 {day:6,e:'🌸',name:'Flower Day',desc:'Forage spots give double. Petals on the lane.'},
 {day:6,e:'☀️',name:'Solstice Fair',desc:'Fish sell double. The longest light of the year.'},
 {day:10,e:'🎪',name:'Harvest Festival',desc:'Everything sells for double. Pies in demand.'},
 {day:8,e:'🏮',name:'Lantern Night',desc:'The village brings gifts. Lanterns on every fence.'}];
function festivalToday(){const f=FESTIVALS[S.season];return S.day===f.day?f:null}
// ---- v10: foraging the valley ----
const FORAGE_SPOTS=[{x:300,y:206},{x:566,y:200},{x:800,y:208},{x:884,y:556},{x:120,y:646}];
const FORAGE_SEASON=['garlic','berry','mushroom','truffle'];
function rollForage(){S.forage=FORAGE_SPOTS.map((sp,i)=>{const r=Math.random();
 const type=i===4?'shell':r<.55?FORAGE_SEASON[S.season]:r<.8?'herb':FORAGE_SEASON[(S.season+1)%4];
 return{x:sp.x,y:sp.y,type,taken:false}})}
function ingCount(id){
 if(!ING[id])return bagCount(id);
 return (id in S.ranch?S.ranch[id]:S.forageBag[id])||0;
}
function ingTake(id){
 if(!ING[id])return takeOne(id);
 const store=id in S.ranch?S.ranch:S.forageBag;
 if(!store[id])return false;
 store[id]--;return true;
}
function ingEmoji(id){return ING[id]?ING[id].e:CROP[id].emoji}
// ---- v9: the village ----
const VILLAGERS=[
 {id:'rosa',name:'Rosa the baker',x:706,y:198,coat:'#c96a7d',hat:'#f8f1de',e:'🥐',
  lines:['A good crust needs patience. So does a farm.','Bring me wheat and I will owe you a loaf.','The festival pie contest is mine this year.','Your grandfather traded me eggs for bread. Fair man.'],
  ask:'The bakery is short. Could you bring me '},
 {id:'mayor',name:'Mayor Plum',x:436,y:198,coat:'#4e5d8a',hat:'#2b2118',e:'🎩',
  lines:['The valley budget is mostly jam, if I am honest.','A tidy farm lifts the whole lane.','The duck and I are not rivals. Officially.','Market day brings the whole valley out.'],
  ask:'For the valley stores, I need '},
 {id:'finn',name:'Finn the fisher',x:486,y:662,coat:'#3f7d6b',hat:'#e8c15a',e:'🎣',
  lines:['Fish bite when the pond ripples. Patience, mostly.','Biscuit watches me fish. Biscuit eats well.','Rain makes the pond generous.','Trade you a story for a strawberry.'],
  ask:'Supper wants company. Could you spare '},
 {id:'wren',name:'Wren the beekeeper',x:300,y:198,coat:'#d9a441',hat:'#6d4423',e:'🐝',
  lines:['Bees know the weather before the sky does.','Honey keeps. Kindness keeps longer.','Your orchard hums. That is a good sign.','Never tap a hive twice. Once is gossip.'],
  ask:'The hives are hungry for flowers. Bring me '},
 {id:'tam',name:'Tam the shepherd',x:580,y:662,coat:'#7a5a8a',hat:'#3c2a4a',e:'🐑',
  lines:['Sheep count themselves, if you let them.','Wool weather coming. I can smell it.','Your terraces hold the hill together.','A good fence is a promise.'],
  ask:'The flock needs feeding up. Could you bring '}];
function villagerState(id){S.villagers=S.villagers||{};S.toolLv=S.toolLv||{};S.forage=S.forage||[];S.forageBag=S.forageBag||{};S.forageTotal=S.forageTotal||0;if(!S.forage.length)rollForage();if(!S.villagers[id])S.villagers[id]={hearts:0,quest:null,doneDay:0};return S.villagers[id]}
const NEIGHBOUR_LINES=['Rain tomorrow, mark my words.','Your cat owes me a fish.','Market day is the day to sell.','Gold crops? Water every single day.','The duck knows things.','Festival on the tenth. Bring pies.','A scarecrow saves more than it costs.','Fish bite when the pond ripples.'];
// ---- v7: the story of Emberbrook, told plainly ----
const STORY={
 title:'Emberbrook Farm',
 intro:['Your grandfather left you a hillside of good soil,','a farmhouse with a kind roof, and a note:','“The valley gives back what you put in.','Earn 5,000 gold by winter’s end, and the farm is yours for good.”','Old Marta next door is watching. The cat, Biscuit, has already moved in.'],
 seasons:['Spring. The soil remembers your grandfather’s hands.','Summer. Long light, thirsty beds, Marta’s tomatoes judging yours.','Autumn. The festival is coming. The valley is watching what you bring.','Winter. Quiet fields, warm windows. The reckoning is close.'],
 legend:['Five thousand gold, earned bed by bed.','The roof is mended, the sign is painted,','and Old Marta tells strangers you were always going to make it.','Biscuit the cat remains unimpressed. The farm is yours.']};
const LETTERS={
 start:{from:'Grandfather, by post',lines:['If you are reading this, the beds are yours.','Water every day. Feed the soil. Sleep when the light goes.','Marta will test you. Pass by being kind and punctual.','Hens and cows earn their keep. Villagers ask favours.','The hedgerows give forage to those who look.','— E. Emberbrook']},
 summer:{from:'Old Marta',lines:['Your spring beds did not embarrass the family name.','Summer drinks more water than you think.','Rain is free labour. Storms are generous.','Bring me a melon sometime. No reason.']},
 autumn:{from:'The valley council',lines:['The harvest festival falls on the tenth day of autumn.','Prices double. Pies are taken seriously here.','Bring your finest. The whole valley will be tasting.']},
 winter:{from:'Grandfather, by post',lines:['Winter is when a farm tells the truth.','Frostberries ripen under snow, like some people.','Whatever the year made of you, finish it warm.','On Lantern Night the valley pays its friendships back.']},
 rich:{from:'The valley bank',lines:['A thousand gold earned. Noted, with respect.','The farmhouse could use paint. So could the sign.','Keep going. Legends are just neighbours who persisted.']}};
const GUIDE=[
 'Turn the soil. Hoe (key 1), click a bed.',
 'Sow a seed. Plant (key 2), click the bed.',
 'Water it. Water (key 3). Rain does this free.',
 'Sleep at the farmhouse (N) and let it grow.',
 'Harvest when the gold ring pulses. Harvest (key 4).',
 'Fill an order on the board (right panel).',
 'Spend gold: seeds, upgrades, or a skill.',
 'Cook a dish (Bag tab) or fish the rippling pond.'];
function guideAdvance(step){if(S.tut===step){S.tut=step+1;gainGold(10);sfx('gift');floater(S.px,S.py-84,'Guide '+(step+1)+'/8 · +10 G','#ffe9a8');
 if(S.tut>=8)S.bannerReq={title:'You know the farm now',sub:'Orders, skills, hens, villagers, forage, festivals. All yours.'};save()}}
function bagCount(id){const b=S.bag[id];return b.n+b.s+b.g+b.sp}
function takeOne(id){const b=S.bag[id];if(b.n>0)b.n--;else if(b.s>0)b.s--;else if(b.g>0)b.g--;else if(b.sp>0)b.sp--;else return false;return true}
function skillLv(id){return (S.skills&&S.skills[id])||0}
function staminaMax(){return 100+25*skillLv('back')}
function marketDay(){return S.day%5===0}
function salesMultiplier(){return S.season===2&&festivalToday()?2:marketDay()?1.5:1}
function orderPay(o){return Math.round((CROP[o.crop].sell*o.qty*1.5+o.bonus)*(1+.1*skillLv('tongue')))}
function checkAch(){S.ach=S.ach||{};for(const a of ACH){if(!S.ach[a.id]&&a.test()){S.ach[a.id]=true;if(a.reward)gainGold(a.reward);S.bannerReq={title:a.e+' '+a.name,sub:a.reward?('The valley approves. +'+a.reward+' G.'):'The valley approves.'};sfx('level')}}}
// ---------------- state ----------------
let S,buttons=[],saveT=0;
function blankPlots(n){const a=[];for(let i=0;i<n;i++)a.push({tilled:false,crop:null,grow:0,stage:0,watered:false,waterDays:0,fert:false,quality:0,sparkle:false});return a}
function newOrder(){const pool=CROPS.filter(c=>c.season===S.season||c.season===(S.season+1)%4);const c=pool[Math.floor(Math.random()*pool.length)];const qty=2+Math.floor(Math.random()*4);return{crop:c.id,qty,days:3+Math.floor(Math.random()*3),bonus:20+Math.floor(Math.random()*41),done:false}}
function newGame(){S={day:1,season:0,year:1,gold:120,stamina:100,time:7.5,tool:'hoe',seed:'pea',tab:'orders',weather:'sunny',forecast:rollWeather(0),seeds:{},bag:{},plots:blankPlots(24),expand:0,can:1,fert:1,sprinkler:false,orders:[],totalEarned:0,totalHarvest:0,combo:0,comboT:0,goalShown:false,yearEndShown:false,overlay:null,msg:'',msgT:0,particles:[],floaters:[],pickups:[],px:300,py:640,dir:1,walk:0,toolAnim:0,tut:0,shake:0,skills:{},ach:{},ordersDone:0,fishT:9,fishOn:0,catX:260,catY:660,catT:40,bannerReq:null,rainbow:false,dishes:{},seenCrops:{},scarecrow:false,neighbourDay:0,petDay:0,title:true,letterQueue:['start'],martaHearts:0,storySeen:{},chickens:0,cows:0,eggsReady:0,milkReady:0,ranch:{egg:0,milk:0,honey:0,apple:0,wool:0,cheese:0},sheep:0,goats:0,pigs:0,ducks:0,horses:0,rabbits:0,alpacas:0,donkeys:0,turkeys:0,woolReady:0,cheeseReady:0,hives:0,honeyReady:0,trees:0,applesReady:0,dog:false,dogX:360,dogY:660,villagers:{},toolLv:{},forage:[],forageBag:{},forageTotal:0};
 CROPS.forEach(c=>{S.seeds[c.id]=c.id==='pea'?6:c.season===0?3:0;S.bag[c.id]={n:0,s:0,g:0,sp:0}});
 S.orders=Array.from({length:ORDER_SLOTS},newOrder);rollForage();S.msg='The farmhouse is yours. Start by turning one of the 24 beds.';S.msgT=5}
function save(){if(q.get('shot'))return;try{const d={...S,particles:[],floaters:[],pickups:[],overlay:null,msgT:0,title:false,paused:false};localStorage.setItem('emberbrook-v2',JSON.stringify(d))}catch(e){}}
function load(){try{const raw=localStorage.getItem('emberbrook-v2');if(!raw)return false;const d=JSON.parse(raw);if(!d||!d.plots)return false;newGame();Object.assign(S,d);S.skills=S.skills||{};S.ach=S.ach||{};S.ordersDone=S.ordersDone||0;S.fishT=9;S.fishOn=0;S.catX=S.px-40;S.catY=S.py+20;S.catT=40;S.bannerReq=null;S.rainbow=false;S.dishes=S.dishes||{};S.seenCrops=S.seenCrops||{};S.scarecrow=!!S.scarecrow;S.neighbourDay=S.neighbourDay||0;S.petDay=S.petDay||0;S.title=true;S.letterQueue=S.letterQueue||[];S.martaHearts=S.martaHearts||0;S.storySeen=S.storySeen||{};S.chickens=S.chickens||0;S.cows=S.cows||0;S.eggsReady=S.eggsReady||0;S.milkReady=S.milkReady||0;S.ranch=S.ranch||{egg:0,milk:0,honey:0};S.ranch.honey=S.ranch.honey||0;S.hives=S.hives||0;S.honeyReady=S.honeyReady||0;S.ranch.apple=S.ranch.apple||0;S.ranch.wool=S.ranch.wool||0;S.ranch.cheese=S.ranch.cheese||0;S.sheep=S.sheep||0;S.goats=S.goats||0;S.pigs=S.pigs||0;S.ducks=S.ducks||0;S.horses=S.horses||0;S.rabbits=S.rabbits||0;S.alpacas=S.alpacas||0;S.donkeys=S.donkeys||0;S.turkeys=S.turkeys||0;S.woolReady=S.woolReady||0;S.cheeseReady=S.cheeseReady||0;S.trees=S.trees||0;S.applesReady=S.applesReady||0;S.dog=!!S.dog;S.dogX=S.px+52;S.dogY=S.py+16;S.villagers=S.villagers||{};S.toolLv=S.toolLv||{};S.particles=[];S.floaters=[];S.pickups=[];S.overlay=null;S.paused=false;
 S.forageBag=S.forageBag||{};S.forage=S.forage||[];if(!S.forage.length)rollForage();
 for(const c of CROPS){S.bag[c.id]??={n:0,s:0,g:0,sp:0};S.seeds[c.id]??=0}
 S.orders=(S.orders||[]).filter(o=>CROP[o.crop]&&!o.done).slice(0,ORDER_SLOTS);
 while(S.orders.length<ORDER_SLOTS)S.orders.push(newOrder());
 return true}catch(e){return false}}
const q=new URLSearchParams(location.search),shot=q.get('shot');
if(shot){newGame()}else if(!load()){newGame()}
// ---------------- helpers ----------------
function cols(){return EXPAND[S.expand].cols}function rows(){return EXPAND[S.expand].rows}
const GX=118,GY=232;function cellW(){return 706/cols()}function cellH(){return 392/rows()}
function plotRect(i){const x=i%cols(),y=Math.floor(i/cols());return{x:GX+x*cellW(),y:GY+y*cellH(),w:cellW()-7,h:cellH()-7}}
function msg(t,sec){S.msg=t;S.msgT=sec||3;$s.textContent=t}
function burst(x,y,col,n){for(let i=0;i<(n||18);i++){const a=Math.random()*6.28,s=40+Math.random()*140;S.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-70,t:0,life:.6+Math.random()*.6,col,r:2+Math.random()*3})}}
function floater(x,y,txt,col){S.floaters.push({x,y,t:2.2,txt,col:col||'#fff'})}
function spend(n){n=Math.max(1,Math.round(n*(1-Math.min(.58,toolTiers()*.015+(S.donkeys||0)*.12))));if(S.stamina<n){msg('You are worn out. Eat something from the bag, or sleep.');return false}S.stamina-=n;return true}
function sellValue(c,qual,spark){const base=CROP[c].sell;const v=spark?base*5:qual===2?base*3:qual===1?base*1.6:base;return Math.round(v*(1+.1*skillLv('tongue'))*salesMultiplier())}
function gainGold(n){S.gold+=n;S.totalEarned+=Math.max(0,n)}
// ---------------- actions ----------------
function waterPlot(p){p.watered=true;if(p.crop){p.waterDays++;if(!p.fert&&Math.random()<.1*skillLv('rainfriend'))p.fert=true}}
function interact(i){const p=S.plots[i];if(!p)return;const r=plotRect(i),cx=r.x+r.w/2,cy=r.y+r.h/2;S.toolAnim=.25;
 if(S.tool==='hoe'){if(p.tilled){msg('That bed is already turned.');return}if(!spend(3))return;p.tilled=true;sfx('hoe');burst(cx,cy,'#8a5a2b',10);guideAdvance(0);if(S.tut===1)msg('Good soil. Now sow something — Plant, key 2.')}
 else if(S.tool==='seed'){const c=CROP[S.seed];if(!p.tilled||p.crop){msg('Seeds want turned, empty soil.');return}if(c.season!==S.season){msg(c.name+' waits for '+SEASONS[c.season].toLowerCase()+'.');return}if(S.seeds[S.seed]<=0){msg('No '+c.name.toLowerCase()+' seeds left. The shop has more.');return}if(!spend(2))return;S.seeds[S.seed]--;p.crop=S.seed;p.grow=0;p.stage=0;p.waterDays=0;p.fert=Boolean(p.residualFeed);p.residualFeed=false;p.quality=0;p.sparkle=false;sfx('plant');burst(cx,cy,'#7ec850',10);guideAdvance(1);if(S.tut===2)msg('In it goes. Water it, key 3, then sleep.')}
 else if(S.tool==='water'){if(!spend(1))return;let n=0;const range=S.can===1?[i]:(S.can===2?[i-1,i,i+1]:[i-cols(),i-1,i,i+1,i+cols()]);
  for(const j of range){const pp=S.plots[j];if(pp&&pp.tilled&&Math.abs((j%cols())-(i%cols()))<=1){waterPlot(pp);n++}}sfx('water');for(let k=0;k<14;k++)S.particles.push({x:cx+(Math.random()-.5)*60,y:cy-34,vx:(Math.random()-.5)*40,vy:70+Math.random()*70,t:0,life:.5,col:'#5db9ff',r:2});if(n>0){guideAdvance(2);if(S.tut===3)msg('That is the whole job: tend, sleep, harvest. N to sleep.')}}
 else if(S.tool==='fert'){if(!p.crop){msg('Feed goes on a growing crop.');return}if(S.fert<=0){msg('Out of plant food. The shop sells a bag for 15 G.');return}if(p.fert){msg('That one has been fed already.');return}if(!spend(1))return;S.fert--;p.fert=true;p.grow+=.6;sfx('pop');burst(cx,cy,'#c39bd3',12)}
 else if(S.tool==='harvest'){if(!p.crop||p.stage<3){msg('Not ripe. Give it another day or two.');return}if(!spend(2))return;const c=CROP[p.crop];
  S.combo=S.comboT>0?S.combo+1:1;S.comboT=2;sfx('harvest',S.combo);
  const qual=p.sparkle?0:p.quality;S.bag[p.crop].n+=qual===0&&!p.sparkle?1:0;if(p.sparkle)S.bag[p.crop].sp++;else if(qual===2)S.bag[p.crop].g++;else if(qual===1)S.bag[p.crop].s++;
  S.pickups.push({x:cx,y:cy,t:0,emoji:c.emoji,spark:p.sparkle});S.totalHarvest++;S.seenCrops=S.seenCrops||{};S.seenCrops[p.crop]=true;
  if(Math.random()<.12*skillLv('hands')){S.bag[p.crop].n++;S.pickups.push({x:cx+16,y:cy-8,t:0,emoji:c.emoji,spark:false});floater(cx,cy-34,'A second helping!','#ffe9a8')}
  checkAch();guideAdvance(4);
  if(p.sparkle||qual===2)sfx('sparkle');floater(cx,cy-14,(p.sparkle?'✨ SPARKLE ':'')+(qual===2?'★ GOLD ':'')+(qual===1?'☆ silver ':'')+c.name+(S.combo>2?'  COMBO ×'+S.combo:''),p.sparkle?'#ffd94d':qual===2?'#ffd94d':'#fff');
  burst(cx,cy,c.col,20);p.residualFeed=p.fert&&Math.random()<.25*skillLv('soil');p.crop=null;p.grow=0;p.stage=0;p.watered=false;p.waterDays=0;p.fert=false;p.quality=0;p.sparkle=false}
 save()}
function deliver(o){if(!S.orders.includes(o)||bagCount(o.crop)<o.qty)return;const b=S.bag[o.crop];let need=o.qty;const take=(k)=>{const t=Math.min(need,b[k]);b[k]-=t;need-=t};take('n');take('s');take('g');take('sp');if(need>0)return;const reward=orderPay(o);S.ordersDone++;checkAch();guideAdvance(5);gainGold(reward);sfx('order');burst(S.px,S.py-50,'#ffd94d',36);floater(S.px,S.py-90,'Delivered · +'+reward+' G','#ffd94d');msg('Delivered. '+reward+' G, bonus and all. The neighbours are pleased.',4);o.done=true;S.orders=S.orders.filter(x=>!x.done);while(S.orders.length<ORDER_SLOTS)S.orders.push(newOrder());save()}
function sleep(){guideAdvance(3);sfx('sleep');setTimeout(()=>sfx('wake'),900);const wmult=WEATHERS[S.weather].grow;
 for(const p of S.plots){if(!p.crop)continue;const rainFed=S.weather==='rain'||S.weather==='storm';if(rainFed&&!p.watered){p.watered=true;p.waterDays++}
  if(S.sprinkler&&!p.watered){p.watered=true;p.waterDays++}
  if(p.watered){const c=CROP[p.crop];let inc=wmult*(p.fert?1.35:1)*(1+.15*skillLv('thumb'));if(S.weather==='snow'&&p.crop!=='frostberry')inc*=.7;p.grow+=inc;p.stage=Math.min(3,Math.floor(p.grow/c.days*3.99));
   if(p.stage>=3&&p.quality===0&&!p.sparkle){const diligence=p.waterDays/c.days;const r=Math.random();const lk=skillLv('lucky')+(S.rainbow?1:0);if(r<.03+.025*lk)p.sparkle=true;else if(diligence>=.8&&r<.22+.08*lk)p.quality=2;else if(diligence>=.5&&r<.5+.07*lk)p.quality=1}}
  p.watered=false}
 for(const o of S.orders)o.days--;S.orders=S.orders.filter(o=>o.days>0);
 S.day++;S.weather=S.forecast;
 if(S.day>10){S.day=1;const wasWinter=S.season===3;S.season=(S.season+1)%4;if(S.season===0)S.year++;
  const lk=['start','summer','autumn','winter'][S.season];if(S.year===1&&lk!=='start'&&!S.storySeen[lk]){S.storySeen[lk]=true;S.letterQueue.push(lk);msg('A letter waits in the mailbox by the farmhouse.',5)}
  if(wasWinter){const t=S.totalEarned;const rank=t>=5000?'Farm Legend':t>=2500?'Master Farmer':t>=1200?'Seasoned Grower':t>=500?'Promising Sprout':'Couch Potato';S.overlay={title:'Year '+(S.year-1)+', done and dusted',lines:['You earned '+t.toLocaleString('en-US')+' G all told.','The valley calls you: '+rank+'.','Earn '+GOAL.toLocaleString('en-US')+' G in total and you are a legend.']};S.yearEndShown=true}}
 S.forecast=rollWeather(S.season);while(S.orders.length<ORDER_SLOTS)S.orders.push(newOrder());
 S.stamina=staminaMax();S.time=7;S.rainbow=false;
 let note=WEATHERS[S.weather].e+' '+WEATHERS[S.weather].n+' today.'+(S.weather==='rain'||S.weather==='storm'?' The rain watered everything.':'');
 const fest=festivalToday();
 if(fest&&S.season===3){let gifts=0;for(const v of VILLAGERS){const st=villagerState(v.id);gifts+=20+st.hearts*15}
  gifts+=20+(S.martaHearts||0)*15;gainGold(gifts);
  note='Lantern Night. The village left gifts worth '+gifts+' G on your step.';
  S.bannerReq={title:'🏮 Lantern Night',sub:'Friendship, paid back in gold: +'+gifts+' G.'}}
 else if(fest){note=fest.name+'. '+fest.desc;S.bannerReq={title:fest.e+' '+fest.name,sub:fest.desc}}
 if(!fest&&!S.scarecrow&&Math.random()<.22){const growing=S.plots.filter(p=>p.crop&&p.stage<3);if(growing.length){const victim=growing[Math.floor(Math.random()*growing.length)];note='Crows took the '+CROP[victim.crop].name.toLowerCase()+' in the night. A scarecrow would stop that.';victim.crop=null;victim.grow=0;victim.stage=0;victim.quality=0;victim.sparkle=false}}
 if(!fest&&marketDay()){note='Market day in the valley. Everything sells half again as dear today.';S.bannerReq={title:'Market day',sub:'Sell today. Prices are half again as kind.'}}
 else if(!fest&&Math.random()<.42){const ev=Math.floor(Math.random()*7);
  if(ev===0){S.rainbow=true;note='A rainbow over Emberbrook. Fine quality comes easier today.';S.bannerReq={title:'🌈 Rainbow morning',sub:'Crops ripen finer under it today.'}}
  else if(ev===1){const pool=CROPS.filter(c=>c.season===S.season);const c=pool[Math.floor(Math.random()*pool.length)];S.seeds[c.id]+=3;note='A travelling merchant left 3 '+c.name.toLowerCase()+' seeds on the step.';S.bannerReq={title:'The merchant passed',sub:'Three '+c.name.toLowerCase()+' seeds, left on your step.'}}
  else if(ev===2){for(const p of S.plots)if(p.crop)p.grow+=.5;note='Bees worked the field all night. Everything is half a day ahead.';S.bannerReq={title:'🐝 Bees at work',sub:'The whole field is half a day ahead.'}}
  else if(ev===3){const g=30+Math.floor(Math.random()*51);gainGold(g);note='The pond duck brought you '+g+' G. Do not ask how.';S.bannerReq={title:'🦆 The duck provides',sub:'+'+g+' G. Do not ask how.'}}
  else if(ev===4){S.stamina=staminaMax()+20;note='A travelling musician played at the lane end. You feel ten years younger.';S.bannerReq={title:'🎻 The musician passed',sub:'Extra energy today. The cat danced.'}}
  else if(ev===5){const t=FORAGE_SEASON[S.season];S.forageBag[t]=(S.forageBag[t]||0)+2;note='Rosa left a basket of '+ING[t].name.toLowerCase()+' on your step.';S.bannerReq={title:'🧺 Rosa’s basket',sub:'Two '+ING[t].name.toLowerCase()+', still cool from the hedgerow.'}}
  else{for(const p of S.plots)if(p.crop&&!p.watered){p.watered=true;p.waterDays++}note='A kind overnight shower watered every bed for you.';S.bannerReq={title:'🌦️ A kind shower',sub:'Every bed watered, free of charge.'}}}
 rollForage();
 if(S.dog&&Math.random()<.6){const pool=CROPS.filter(c=>c.season===S.season);const c=pool[Math.floor(Math.random()*pool.length)];
  S.seeds[c.id]+=2;note+=' Pepper dug up 2 '+c.name.toLowerCase()+' seeds by the fence.'}
 if(S.chickens>0)S.eggsReady=Math.min(S.chickens*2,S.eggsReady+S.chickens);
 if(S.cows>0)S.milkReady=Math.min(S.cows*2,S.milkReady+S.cows);
 if(S.hives>0&&S.season!==3){const yieldToday=S.hives+skillLv('beefriend');S.honeyReady=Math.min(yieldToday*2,S.honeyReady+yieldToday)}
 if(S.trees>0&&S.season!==3&&S.day%3===0)S.applesReady=Math.min(S.trees*2,S.applesReady+S.trees);
 if(S.sheep>0)S.woolReady=Math.min(S.sheep*2,S.woolReady+S.sheep);
 if(S.alpacas>0)S.woolReady=Math.min(12,S.woolReady+S.alpacas*2);
 if(S.turkeys>0)S.eggsReady=Math.min(16,S.eggsReady+S.turkeys);
 if(S.goats>0)S.cheeseReady=Math.min(S.goats*2,S.cheeseReady+S.goats);
 if(S.ducks>0)S.eggsReady=Math.min(12,S.eggsReady+S.ducks);
 if(S.pigs>0&&Math.random()<.5){S.forageBag=S.forageBag||{};S.forageBag.truffle=(S.forageBag.truffle||0)+S.pigs;S.forageTotal=(S.forageTotal||0)+S.pigs}
 if(S.eggsReady||S.milkReady||S.honeyReady||S.applesReady)note+=' The yard is waiting: '+(S.eggsReady?S.eggsReady+' eggs ':'')+(S.milkReady?S.milkReady+' milk ':'')+(S.honeyReady?S.honeyReady+' honey ':'')+(S.applesReady?S.applesReady+' apples':'')+' to collect.';
 msg(note,5);checkAch();if(S.totalEarned>=1000&&!S.storySeen.rich){S.storySeen.rich=true;S.letterQueue.push('rich')}
 if(S.totalEarned>=GOAL&&!S.goalShown){S.goalShown=true;S.overlay={title:'Farm Legend',lines:STORY.legend}}
 save()}
function interactObject(id, index){
 if(id==='mail'){if(S.letterQueue&&S.letterQueue.length){const L=LETTERS[S.letterQueue.shift()];S.overlay={title:L.from,lines:L.lines};sfx('gift');save()}else msg('The mailbox is empty. The valley is quiet today.',3);return}
 if(id==='sleep'){sleep();return}
 if(id==='flock'){let got='';if(S.woolReady>0){S.ranch.wool+=S.woolReady;got+='+'+S.woolReady+' wool ';S.woolReady=0}if(S.cheeseReady>0){S.ranch.cheese+=S.cheeseReady;got+='+'+S.cheeseReady+' cheese';S.cheeseReady=0}if(got){floater(880,320,got,'#fff3d6');sfx('coin');save()}else msg('The flock is grazing. Wool and cheese come with the morning.',3);return}
 if(id==='eggs'){if(S.eggsReady>0){S.ranch.egg+=S.eggsReady;floater(70,300,'+'+S.eggsReady+' eggs','#fff3d6');S.eggsReady=0;sfx('cluck');save()}else{sfx('cluck');msg('The hens are thinking about it. Eggs come with the morning.',3)}return}
 if(id==='milk'){if(S.milkReady>0){S.ranch.milk+=S.milkReady;floater(884,240,'+'+S.milkReady+' milk','#fff3d6');S.milkReady=0;sfx('moo');save()}else{sfx('moo');msg('She is saving it for tomorrow morning.',3)}return}
 if(id==='apples'){if(S.applesReady>0){S.ranch.apple+=S.applesReady;floater(330,104,'+'+S.applesReady+' apples','#ffd9d0');S.applesReady=0;sfx('gift');save()}else msg(S.season===3?'The orchard sleeps under snow.':'Apples ripen every third day. Patience, and pie.',3);return}
 if(id==='honey'){if(S.honeyReady>0){S.ranch.honey+=S.honeyReady;floater(560,128,'+'+S.honeyReady+' honey','#ffe9a8');S.honeyReady=0;sfx('gift');save()}else msg(S.season===3?'The bees are asleep for winter.':'The bees are still working. Honey comes with the morning.',3);return}
 if(id==='forage'){const f=S.forage[index];if(f&&!f.taken){f.taken=true;const dbl=(S.season===0&&festivalToday())?2:1;S.forageBag[f.type]=(S.forageBag[f.type]||0)+dbl;S.forageTotal=(S.forageTotal||0)+dbl;
   S.stamina=Math.max(0,S.stamina-2);sfx('sparkle');burst(f.x,f.y-8,'#b7e3a8',14);floater(f.x,f.y-26,ING[f.type].e+' '+ING[f.type].name,'#dff2c8');
   msg('Gathered '+ING[f.type].name.toLowerCase()+' — sells for '+ING[f.type].sell+' G, or cook with it.',3);checkAch();save();return}}
 if(id==='villager'){const v=VILLAGERS[index];if(v){const st=villagerState(v.id),key=S.year*100+S.season*10+S.day;
   if(st.quest&&bagCount(st.quest.crop)>=st.quest.qty){for(let k=0;k<st.quest.qty;k++)takeOne(st.quest.crop);
    gainGold(st.quest.reward);const previousHearts=st.hearts;st.hearts+=1+(Math.random()<.15*skillLv('heart')?1:0);const rw=st.quest.reward;st.quest=null;st.doneDay=key;sfx('order');
    floater(v.x,v.y-78,'+'+rw+' G · ❤️','#ffd9e8');msg(v.name+': “You are a friend of the valley.” +'+rw+' G.',4);
    if(previousHearts<3&&st.hearts>=3){gainGold(100);S.bannerReq={title:v.name+' trusts you',sub:'A hundred gold, and the good gossip.'}}
    if(previousHearts<6&&st.hearts>=6){gainGold(250);S.bannerReq={title:v.name+'’s favourite farmer',sub:'Two hundred and fifty gold. Do not tell Marta.'}}
    checkAch();save()}
   else if(st.quest){msg(v.name+' still needs '+st.quest.qty+' '+CROP[st.quest.crop].name.toLowerCase()+' — you have '+bagCount(st.quest.crop)+'.',4)}
   else if(st.doneDay!==key){const pool=CROPS.filter(c=>c.season===S.season);const c=pool[Math.floor(Math.random()*pool.length)];
    const qty=2+Math.floor(Math.random()*3);st.quest={crop:c.id,qty,reward:Math.round(c.sell*qty*1.6)+20};
    sfx('gift');msg(v.name+': “'+v.ask+qty+' '+c.name.toLowerCase()+'? I will pay '+st.quest.reward+' G.”',5);save()}
   else msg(v.name+': “'+v.lines[(S.day+S.season)%v.lines.length]+'”',4);
   return}}
 if(id==='marta'){const key=S.year*100+S.season*10+S.day;if(S.neighbourDay!==key){S.neighbourDay=key;S.martaHearts=(S.martaHearts||0)+1;
   if(S.martaHearts===3){S.seeds[CROPS.filter(c=>c.season===S.season)[0].id]+=5;S.bannerReq={title:'Marta approves of you',sub:'Five seeds, and the good chair on her porch.'}}
   if(S.martaHearts===7){gainGold(200);S.bannerReq={title:'Marta’s favourite neighbour',sub:'She pressed 200 G into your hand. “For the roof.”'}}const pool=CROPS.filter(c=>c.season===S.season);const c=pool[Math.floor(Math.random()*pool.length)];S.seeds[c.id]+=2;sfx('gift');floater(884,378,'+2 '+c.name+' seeds','#ffe9a8');msg('Old Marta presses two '+c.name.toLowerCase()+' seeds into your hand. "Plant them well."',4)}else msg('Old Marta: "'+NEIGHBOUR_LINES[(S.day+S.season)%NEIGHBOUR_LINES.length]+'"',4);save();return}
 if(id==='dog'&&S.dog){burst(S.dogX,S.dogY-26,'#e88bb0',12);sfx('bark');
   floater(S.dogX,S.dogY-44,'Pepper approves of you.','#ffd9e8');return}
 if(id==='cat'){burst(S.catX,S.catY-24,'#e88bb0',12);sfx('purr');const key=S.year*100+S.season*10+S.day;if(S.petDay!==key){S.petDay=key;S.stamina=Math.min(staminaMax(),S.stamina+3);floater(S.catX,S.catY-40,'Purr. +3 energy','#ffd9e8')}else floater(S.catX,S.catY-40,'Purr.','#ffd9e8');return}
 if(id==='fish'){if(S.fishOn>0){S.fishOn=0;S.fishT=14+Math.random()*16;const big=Math.random()<.18;let g=big?90+Math.floor(Math.random()*61):15+Math.floor(Math.random()*26);if(S.season===1&&festivalToday())g*=2;g=Math.round(g*(1+.12*skillLv('angler')));gainGold(g);sfx('fish');guideAdvance(7);burst(180,700,'#8fd0e2',22);floater(180,664,(big?'A whopper! ':'A fish! ')+'+'+g+' G','#ffe9a8');msg(big?'A whopper. The duck is furious.':'A fine fish. The duck pretends not to care.',3.5);save()}else{sfx('splash');msg('The pond is quiet. Watch for ripples.',2.5)}return}
}
// Deterministic, interactive game states used for the four captures.
// A capture never reads or writes a player's save.
const SHOWCASES={
 farm:{season:2,day:8,time:17.3,expand:3,tab:'skills',tool:'harvest',weather:'sunny',forecast:'cloudy',
   gold:1380,earned:2140,seed:'pumpkin',planting:['pumpkin','wheat','grape','pear','chestnut','garliccrop'],farmer:[512,494]},
 orders:{season:0,day:4,time:9.5,expand:0,tab:'orders',tool:'seed',weather:'sunny',forecast:'windy',
   gold:340,earned:420,seed:'pea',planting:['pea','strawberry','tulip','turnip','carrot','daffodil'],farmer:[480,516]},
 rain:{season:1,day:6,time:13,expand:1,tab:'shop',tool:'water',weather:'rain',forecast:'storm',
   gold:412,earned:860,seed:'tomato',planting:['tomato','corn','melon','pepper','eggplant','basil'],farmer:[520,520]},
 dusk:{season:3,day:8,time:18.6,expand:1,tab:'bag',tool:'harvest',weather:'snow',forecast:'sunny',
   gold:920,earned:3260,seed:'frostberry',planting:['frostberry','kale','cabbage','broccoli','beet','wintermelon'],farmer:[432,530]},
};
function stageShot(name){
 const take=SHOWCASES[name];
 if(!take)return;
 const {season,day,time,expand,tab,tool,weather,forecast,gold,seed,planting,farmer}=take;
 Object.assign(S,{season,day,time,expand,tab,tool,weather,forecast,gold,seed,totalEarned:take.earned,tut:8,title:false,
   chickens:4,cows:2,sheep:3,goats:2,pigs:2,ducks:3,horses:1,rabbits:3,alpacas:2,donkeys:1,turkeys:3,hives:3,trees:3,
   eggsReady:3,milkReady:2,woolReady:2,cheeseReady:1,honeyReady:2,applesReady:season===3?0:3,dog:true,
   px:farmer[0],py:farmer[1],face:.62,catX:farmer[0]-46,catY:farmer[1]+16,dogX:farmer[0]+61,dogY:farmer[1]+21,
   ranch:{egg:4,milk:2,honey:3,apple:2,wool:2,cheese:1},martaHearts:4,scarecrow:true,letterQueue:[SEASONS[season].toLowerCase()].map((s)=>s==='spring'?'start':s),
   villagers:{rosa:{hearts:3,quest:{crop:'wheat',qty:3,reward:180},doneDay:0},mayor:{hearts:2,quest:null,doneDay:0},finn:{hearts:1,quest:null,doneDay:0}},
   fishOn:3,forageBag:{mushroom:2,garlic:1,berry:3},seenCrops:{pea:true,strawberry:true,turnip:true,tomato:true,wheat:true,pumpkin:true,[seed]:true},
   msg:'',msgT:0,
 });
 S.forage=FORAGE_SPOTS.map((spot,i)=>({...spot,type:i===4?'shell':i===1?'herb':FORAGE_SEASON[season],taken:false}));
 S.plots=blankPlots(cols()*rows());
 const choices=planting.filter((id)=>CROP[id]);
 for(const [i,plot] of S.plots.entries()){
   const row=Math.floor(i/cols()),col=i%cols();
   plot.tilled=(i+row*2)%11!==1;
   if(!plot.tilled||(i+row)%9===2)continue;
   const crop=choices[(name==='farm'?Math.floor(col/2)+row*2:row+Math.floor(col/2))%choices.length];
   const stage=(col+row*2)%8<4?3:(i+2*row)%4;
   plot.crop=crop;plot.stage=stage;plot.grow=CROP[crop].days*[0,.35,.62,1][stage];
   plot.watered=(i+row)%3!==0||weather==='rain';plot.waterDays=stage+1;
   plot.quality=stage===3&&i%8===0?2:0;plot.sparkle=stage===3&&i%29===8;
 }
 S.seeds[seed]=name==='orders'?9:6;S.bag[seed].n=name==='dusk'?4:3;
 S.orders=(name==='orders'?['pea','strawberry','turnip','carrot','tulip']:choices.slice(0,5)).map((crop,i)=>
   ({crop,qty:[3,4,2,4,2][i],days:3+i%3,bonus:35+i*5,done:false}));
 if(name==='orders'){S.bag.strawberry.n=2;S.ordersDone=37}
 if(name==='rain'){S.can=2;S.fert=3}
 if(name==='farm'){
   S.sprinkler=true;S.can=3;S.skills={boots:2,thumb:1,lucky:2,tongue:1,hands:1};
   S.toolLv={hoe:2,can:3,sickle:2,basket:1,boots:2,rod:1};
   S.ach={first:true,earn500:true,earn1000:true,expand:true,skills5:true,rancher:true,sprinkler:true};
 }
 if(name==='dusk'){S.dishes={stew:1,custard:2};S.ranch.apple=0}
}
if(shot)stageShot(shot);

// ---- v37 valley systems expansion (build session, authored) ----
// Six new playable systems layered on the existing farm:
//   1. The Greenhouse — off-season growing in six glass beds.
//   2. The Seed Bank — deposit surplus seed, withdraw with interest.
//   3. Compost & soil health — turn waste into rich beds.
//   4. Preserves Pantry — jar produce for festival prices.
//   5. Valley Errands — a rotating board of neighbourly tasks.
//   6. The Almanac Trials — seasonal challenges with ribbons.
// State lives under S.valley so old saves migrate cleanly.

const GREENHOUSE_BEDS = 6;
const GREENHOUSE_CROPS = [
  { id:'gh_tomato',   name:'Glasshouse tomato',   days:5, seed:26, sell:88,  emoji:'🍅' },
  { id:'gh_cucumber', name:'Glasshouse cucumber', days:4, seed:20, sell:66,  emoji:'🥒' },
  { id:'gh_pepper',   name:'Glasshouse pepper',   days:6, seed:30, sell:104, emoji:'🫑' },
  { id:'gh_herb',     name:'Glasshouse basil',    days:3, seed:14, sell:48,  emoji:'🌿' },
  { id:'gh_berry',    name:'Glasshouse berry',    days:6, seed:34, sell:118, emoji:'🍓' },
  { id:'gh_melon',    name:'Glasshouse melon',    days:7, seed:38, sell:136, emoji:'🍈' },
  { id:'gh_greens',   name:'Glasshouse greens',   days:3, seed:12, sell:42,  emoji:'🥬' },
  { id:'gh_flower',   name:'Glasshouse orchid',   days:8, seed:44, sell:168, emoji:'🌸' },
];
const COMPOST_RECIPES = [
  { id:'leaf_mould', name:'Leaf mould',      input:'forage', qty:3, days:2, boost:1.15 },
  { id:'rich_mix',   name:'Rich valley mix', input:'crop',   qty:4, days:3, boost:1.30 },
  { id:'golden_rot', name:'Golden rot',      input:'dish',   qty:2, days:4, boost:1.50 },
];
const PRESERVE_RECIPES = [
  { id:'jam',      name:'Orchard jam',      needs:'apple',   qty:2, sell:150, emoji:'🍯' },
  { id:'pickles',  name:'Terrace pickles',  needs:'cucumber',qty:2, sell:132, emoji:'🥒' },
  { id:'chutney',  name:'Autumn chutney',   needs:'pumpkin', qty:2, sell:168, emoji:'🎃' },
  { id:'cordial',  name:'Berry cordial',    needs:'strawberry',qty:3,sell:190, emoji:'🍓' },
  { id:'honeycomb',name:'Honeycomb box',    needs:'honey',   qty:2, sell:176, emoji:'🍯' },
  { id:'wool_yarn',name:'Valley yarn',      needs:'wool',    qty:2, sell:164, emoji:'🧶' },
  { id:'cheese_wheel',name:'Aged cheese wheel',needs:'cheese',qty:2,sell:240, emoji:'🧀' },
  { id:'dried_fruit',name:'Dried fruit tray',needs:'fig',     qty:3, sell:158, emoji:'🍇' },
];
const ERRANDS = [
  { id:'e01', who:'Rosa',   text:'Carry a warm loaf to the miller',        reward:60,  hearts:1 },
  { id:'e02', who:'Finn',   text:'Mend the pond jetty before dusk',        reward:75,  hearts:1 },
  { id:'e03', who:'Marta',  text:'Gather windfall apples by the lane',     reward:55,  hearts:1 },
  { id:'e04', who:'Plum',   text:'Polish the village notice board',        reward:50,  hearts:1 },
  { id:'e05', who:'Wren',   text:'Move a hive away from the footpath',     reward:90,  hearts:1 },
  { id:'e06', who:'Tam',    text:'Count the flock at the east gate',       reward:65,  hearts:1 },
  { id:'e07', who:'Rosa',   text:'Taste-test three festival pies',         reward:45,  hearts:2 },
  { id:'e08', who:'Finn',   text:'Untangle the spare fishing lines',       reward:58,  hearts:1 },
  { id:'e09', who:'Marta',  text:'Water the window boxes on the lane',     reward:52,  hearts:1 },
  { id:'e10', who:'Plum',   text:'Hang bunting for market day',            reward:70,  hearts:1 },
  { id:'e11', who:'Wren',   text:'Plant bee balm along the aqueduct',      reward:84,  hearts:2 },
  { id:'e12', who:'Tam',    text:'Patch the pasture fence',                reward:88,  hearts:1 },
  { id:'e13', who:'Rosa',   text:'Deliver jam to the lantern keeper',      reward:62,  hearts:1 },
  { id:'e14', who:'Finn',   text:'Clear reeds from the swimming spot',     reward:72,  hearts:1 },
  { id:'e15', who:'Marta',  text:'Sort the seed library by season',        reward:66,  hearts:2 },
  { id:'e16', who:'Plum',   text:'Judge the scarecrow contest',            reward:95,  hearts:2 },
  { id:'e17', who:'Wren',   text:'Smoke the hives before harvest',         reward:92,  hearts:1 },
  { id:'e18', who:'Tam',    text:'Shear the two oldest ewes',              reward:98,  hearts:1 },
  { id:'e19', who:'Rosa',   text:'Knead dough for the harvest supper',     reward:68,  hearts:1 },
  { id:'e20', who:'Finn',   text:'Row the lanterns out at dusk',           reward:110, hearts:2 },
];
const TRIALS = [
  { id:'t_spring', season:0, name:'Spring Trial: first greens',   goal:12, metric:'harvest', ribbon:'🌱' },
  { id:'t_summer', season:1, name:'Summer Trial: long light',     goal:20, metric:'harvest', ribbon:'☀️' },
  { id:'t_autumn', season:2, name:'Autumn Trial: heavy baskets',  goal:26, metric:'harvest', ribbon:'🍂' },
  { id:'t_winter', season:3, name:'Winter Trial: warm stores',    goal:8,  metric:'preserves',ribbon:'❄️' },
  { id:'t_orders', season:-1,name:'Order Trial: five in a row',   goal:5,  metric:'orders',  ribbon:'📋' },
  { id:'t_hearts', season:-1,name:'Friendship Trial: full lane',  goal:18, metric:'hearts',  ribbon:'💛' },
  { id:'t_forage', season:-1,name:'Forager Trial: wild pantry',   goal:30, metric:'forage',  ribbon:'🧺' },
  { id:'t_kitchen',season:-1,name:'Kitchen Trial: fifty plates',  goal:50, metric:'dishes',  ribbon:'🍳' },
];
const SEED_BANK_TIERS = [
  { name:'Pouch shelf',  cap:40,  rate:0.05 },
  { name:'Oak drawer',   cap:120, rate:0.10 },
  { name:'Stone vault',  cap:300, rate:0.16 },
];
const SOIL_LEVELS = [
  { name:'Tired soil',   min:0,   grow:0.92, quality:0.00 },
  { name:'Honest soil',  min:20,  grow:1.00, quality:0.02 },
  { name:'Kind soil',    min:50,  grow:1.08, quality:0.05 },
  { name:'Rich soil',    min:90,  grow:1.16, quality:0.09 },
  { name:'Legend soil',  min:140, grow:1.25, quality:0.14 },
];

function valleyState(){
  if(!S.valley){
    S.valley = {
      greenhouse: Array.from({length:GREENHOUSE_BEDS},
        () => ({ crop:null, grow:0, watered:false })),
      seedBank: {}, seedBankTier: 0,
      compost: [], soilHealth: 35,
      preserves: {}, preservesMade: 0,
      errandsDone: {}, errandDay: 0, errandBoard: [],
      trials: {}, ribbons: [],
      irrigation: false, coldFrames: 0,
    };
  }
  return S.valley;
}
function soilLevel(){
  const v = valleyState();
  let level = SOIL_LEVELS[0];
  for(const entry of SOIL_LEVELS)
    if(v.soilHealth >= entry.min) level = entry;
  return level;
}
function greenhousePlant(bedIndex, cropId){
  const v = valleyState();
  const bed = v.greenhouse[bedIndex];
  const crop = GREENHOUSE_CROPS.find(c => c.id === cropId);
  if(!bed || !crop || bed.crop) return false;
  if(S.gold < crop.seed) return false;
  S.gold -= crop.seed;
  bed.crop = cropId;
  bed.grow = 0;
  bed.watered = true;
  return true;
}
function greenhouseWater(bedIndex){
  const bed = valleyState().greenhouse[bedIndex];
  if(!bed || !bed.crop) return false;
  bed.watered = true;
  return true;
}
function greenhouseHarvest(bedIndex){
  const v = valleyState();
  const bed = v.greenhouse[bedIndex];
  if(!bed || !bed.crop) return 0;
  const crop = GREENHOUSE_CROPS.find(c => c.id === bed.crop);
  if(!crop || bed.grow < crop.days) return 0;
  const festivalBonus = festivalToday() ? 1.5 : 1;
  const earned = Math.round(crop.sell * festivalBonus);
  S.gold += earned;
  S.totalEarned = (S.totalEarned || 0) + earned;
  bed.crop = null;
  bed.grow = 0;
  bed.watered = false;
  return earned;
}
function greenhouseTick(){
  const v = valleyState();
  const soil = soilLevel();
  for(const bed of v.greenhouse){
    if(!bed.crop) continue;
    const crop = GREENHOUSE_CROPS.find(c => c.id === bed.crop);
    if(!crop) continue;
    const rate = (bed.watered ? 1 : 0.45) * soil.grow;
    bed.grow = Math.min(crop.days, bed.grow + rate);
    bed.watered = v.irrigation;
  }
}
function seedBankDeposit(cropId, qty){
  const v = valleyState();
  const tier = SEED_BANK_TIERS[v.seedBankTier];
  const held = Object.values(v.seedBank).reduce((a,b) => a+b, 0);
  const room = Math.max(0, tier.cap - held);
  const move = Math.min(qty, room, S.seeds[cropId] || 0);
  if(move <= 0) return 0;
  S.seeds[cropId] -= move;
  v.seedBank[cropId] = (v.seedBank[cropId] || 0) + move;
  return move;
}
function seedBankWithdraw(cropId, qty){
  const v = valleyState();
  const held = v.seedBank[cropId] || 0;
  const move = Math.min(qty, held);
  if(move <= 0) return 0;
  v.seedBank[cropId] -= move;
  S.seeds[cropId] = (S.seeds[cropId] || 0) + move;
  return move;
}
function seedBankTick(){
  const v = valleyState();
  const tier = SEED_BANK_TIERS[v.seedBankTier];
  for(const cropId of Object.keys(v.seedBank)){
    const held = v.seedBank[cropId];
    if(held >= 10) v.seedBank[cropId] = held + Math.floor(held * tier.rate / 10);
  }
}
function seedBankUpgrade(){
  const v = valleyState();
  const next = SEED_BANK_TIERS[v.seedBankTier + 1];
  if(!next) return false;
  const cost = v.seedBankTier === 0 ? 350 : 900;
  if(S.gold < cost) return false;
  S.gold -= cost;
  v.seedBankTier += 1;
  return true;
}
function compostStart(recipeId){
  const v = valleyState();
  const recipe = COMPOST_RECIPES.find(r => r.id === recipeId);
  if(!recipe || v.compost.length >= 3) return false;
  v.compost.push({ recipe: recipeId, daysLeft: recipe.days });
  return true;
}
function compostTick(){
  const v = valleyState();
  const finished = [];
  for(const bin of v.compost){
    bin.daysLeft -= 1;
    if(bin.daysLeft <= 0) finished.push(bin);
  }
  v.compost = v.compost.filter(bin => bin.daysLeft > 0);
  for(const bin of finished){
    const recipe = COMPOST_RECIPES.find(r => r.id === bin.recipe);
    if(recipe) v.soilHealth = Math.min(160,
      v.soilHealth + Math.round(recipe.boost * 14));
  }
  v.soilHealth = Math.max(0, v.soilHealth - 1);
  return finished.length;
}
function preserveMake(recipeId){
  const v = valleyState();
  const recipe = PRESERVE_RECIPES.find(r => r.id === recipeId);
  if(!recipe) return false;
  const bagCount = S.bag[recipe.needs] ? S.bag[recipe.needs].n : 0;
  const ranchCount = S.ranch ? (S.ranch[recipe.needs] || 0) : 0;
  if(bagCount + ranchCount < recipe.qty) return false;
  let remaining = recipe.qty;
  if(S.bag[recipe.needs]){
    const take = Math.min(remaining, S.bag[recipe.needs].n);
    S.bag[recipe.needs].n -= take;
    remaining -= take;
  }
  if(remaining > 0 && S.ranch)
    S.ranch[recipe.needs] = Math.max(0, (S.ranch[recipe.needs] || 0) - remaining);
  v.preserves[recipeId] = (v.preserves[recipeId] || 0) + 1;
  v.preservesMade += 1;
  return true;
}
function preserveSell(recipeId){
  const v = valleyState();
  const recipe = PRESERVE_RECIPES.find(r => r.id === recipeId);
  if(!recipe || !(v.preserves[recipeId] > 0)) return 0;
  const festivalBonus = festivalToday() ? 2 : 1;
  const marketBonus = S.day % 5 === 0 ? 1.5 : 1;
  const earned = Math.round(recipe.sell * festivalBonus * marketBonus);
  v.preserves[recipeId] -= 1;
  S.gold += earned;
  S.totalEarned = (S.totalEarned || 0) + earned;
  return earned;
}
function errandBoardRefresh(){
  const v = valleyState();
  if(v.errandDay === S.day && v.errandBoard.length) return v.errandBoard;
  v.errandDay = S.day;
  const pool = ERRANDS.filter(e => !v.errandsDone[e.id]);
  const picks = [];
  let seed = S.day * 37 + S.season * 101;
  while(picks.length < 3 && pool.length){
    seed = (seed * 1103515245 + 12345) % 2147483648;
    picks.push(pool.splice(seed % pool.length, 1)[0].id);
  }
  v.errandBoard = picks;
  return picks;
}
function errandComplete(errandId){
  const v = valleyState();
  const errand = ERRANDS.find(e => e.id === errandId);
  if(!errand || v.errandsDone[errandId]) return 0;
  if(!errandBoardRefresh().includes(errandId)) return 0;
  v.errandsDone[errandId] = true;
  v.errandBoard = v.errandBoard.filter(id => id !== errandId);
  S.gold += errand.reward;
  S.totalEarned = (S.totalEarned || 0) + errand.reward;
  return errand.reward;
}
function trialProgress(trial){
  const v = valleyState();
  switch(trial.metric){
    case 'harvest':   return S.totalHarvest || 0;
    case 'preserves': return v.preservesMade || 0;
    case 'orders':    return S.ordersDone || 0;
    case 'hearts': {
      let hearts = S.martaHearts || 0;
      for(const id of Object.keys(S.villagers || {}))
        hearts += S.villagers[id].hearts || 0;
      return hearts;
    }
    case 'forage':    return S.forageTotal || 0;
    case 'dishes':    return Object.values(S.dishes || {})
                        .reduce((a,b) => a+b, 0);
    default:          return 0;
  }
}
function trialCheck(){
  const v = valleyState();
  const won = [];
  for(const trial of TRIALS){
    if(v.trials[trial.id]) continue;
    if(trial.season >= 0 && trial.season !== S.season) continue;
    if(trialProgress(trial) >= trial.goal){
      v.trials[trial.id] = true;
      v.ribbons.push(trial.ribbon);
      S.gold += 150;
      won.push(trial);
    }
  }
  return won;
}
function irrigationInstall(){
  const v = valleyState();
  if(v.irrigation || S.gold < 650) return false;
  S.gold -= 650;
  v.irrigation = true;
  return true;
}
function coldFrameBuy(){
  const v = valleyState();
  if(v.coldFrames >= 4 || S.gold < 220) return false;
  S.gold -= 220;
  v.coldFrames += 1;
  return true;
}
function valleyDailyTick(){
  greenhouseTick();
  seedBankTick();
  compostTick();
  errandBoardRefresh();
  return trialCheck();
}
function valleySummary(){
  const v = valleyState();
  const soil = soilLevel();
  return {
    greenhouseReady: v.greenhouse.filter(bed => {
      if(!bed.crop) return false;
      const crop = GREENHOUSE_CROPS.find(c => c.id === bed.crop);
      return crop && bed.grow >= crop.days;
    }).length,
    seedBankHeld: Object.values(v.seedBank).reduce((a,b) => a+b, 0),
    seedBankTier: SEED_BANK_TIERS[v.seedBankTier].name,
    soil: soil.name,
    soilHealth: v.soilHealth,
    preserves: Object.values(v.preserves).reduce((a,b) => a+b, 0),
    errands: errandBoardRefresh().length,
    ribbons: v.ribbons.length,
    irrigation: v.irrigation,
    coldFrames: v.coldFrames,
  };
}
valleyState();
window.EmberSystems = {
  GREENHOUSE_CROPS, COMPOST_RECIPES, PRESERVE_RECIPES,
  ERRANDS, TRIALS, SEED_BANK_TIERS, SOIL_LEVELS,
  valleyState, soilLevel, valleySummary, valleyDailyTick,
  greenhousePlant, greenhouseWater, greenhouseHarvest,
  seedBankDeposit, seedBankWithdraw, seedBankUpgrade,
  compostStart, preserveMake, preserveSell,
  errandBoardRefresh, errandComplete, trialCheck,
  irrigationInstall, coldFrameBuy,
};
// ---- end v37 valley systems expansion ----
