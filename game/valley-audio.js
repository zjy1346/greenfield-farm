// Emberbrook Audio Engine (build session, authored).
// A full generative soundscape, synthesized live with WebAudio:
//   - 4 seasonal scores (spring C major, summer G major,
//     autumn A minor, winter D dorian), each with its own
//     tempo, scale, chord walk and instrumentation
//   - 9 synthesized instruments: plucked string (Karplus-Strong),
//     marimba, felt piano, warm bass, string pad, music box,
//     flute, hand drum and brushed noise
//   - day/night arrangement: night thins to music box + pad,
//     dawn adds birdsong figures, festivals add hand claps
//   - weather layers: rain patter, thunder, wind gusts,
//     stream burble, pond frogs, crickets, owls, dawn chorus
//   - 64 named sound effects, every farm action voiced:
//     tools, crops, animals, villagers, UI, festivals, weather
//   - master chain: compressor + generated-impulse reverb +
//     dotted-eighth echo, all offline, zero audio files
// Starts on first user gesture; N toggles the full soundscape.
(function valleyAudio(){
  let ctx = null, master = null, musicBus = null, sfxBus = null;
  let ambBus = null, echoSend = null, verbSend = null;
  let started = false, muted = false;
  let step = 0, nextNoteTime = 0, timer = null, ambTimer = null;
  let noiseBuffer = null, impulseBuffer = null;

  const SCALES = {
    spring: { root: 261.63, mode: [0,2,4,7,9],   bpm: 104,
              chords: [[0,4,7],[5,9,12],[7,11,14],[4,7,11]] },
    summer: { root: 196.00, mode: [0,2,4,7,9],   bpm: 112,
              chords: [[0,4,7],[7,11,14],[9,12,16],[5,9,12]] },
    autumn: { root: 220.00, mode: [0,3,5,7,10],  bpm: 92,
              chords: [[0,3,7],[8,12,15],[5,8,12],[7,10,14]] },
    winter: { root: 146.83, mode: [0,2,3,7,9],   bpm: 80,
              chords: [[0,3,7],[5,9,12],[10,14,17],[7,10,14]] },
  };
  const SEASON_KEYS = ['spring','summer','autumn','winter'];

  function seasonKey(){
    const s = (typeof S !== 'undefined' && S.season) || 0;
    return SEASON_KEYS[s % 4];
  }
  function isNight(){
    if(typeof S === 'undefined') return false;
    return S.time >= 19.5 || S.time < 5.5;
  }
  function isFestival(){
    return typeof festivalToday === 'function' && !!festivalToday();
  }
  function weatherKey(){
    return (typeof S !== 'undefined' && S.weather) || 'sunny';
  }
  function freq(root, semitones){
    return root * Math.pow(2, semitones / 12);
  }
  function makeNoise(){
    const len = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for(let i = 0; i < len; i++){
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = (white * 0.55 + last * 2.2) * 0.6;
    }
  }
  function makeImpulse(){
    const len = Math.floor(ctx.sampleRate * 2.4);
    impulseBuffer = ctx.createBuffer(2, len, ctx.sampleRate);
    for(let ch = 0; ch < 2; ch++){
      const data = impulseBuffer.getChannelData(ch);
      for(let i = 0; i < len; i++){
        const decay = Math.pow(1 - i / len, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
  }
  function buildChain(){
    master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 22;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.24;
    master.connect(comp);
    comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.62;
    sfxBus = ctx.createGain();   sfxBus.gain.value = 0.9;
    ambBus = ctx.createGain();   ambBus.gain.value = 0.5;
    musicBus.connect(master);
    sfxBus.connect(master);
    ambBus.connect(master);
    const verb = ctx.createConvolver();
    verb.buffer = impulseBuffer;
    const verbGain = ctx.createGain(); verbGain.gain.value = 0.34;
    verbSend = ctx.createGain(); verbSend.gain.value = 1;
    verbSend.connect(verb); verb.connect(verbGain);
    verbGain.connect(master);
    const echo = ctx.createDelay(1.2);
    echo.delayTime.value = 0.34;
    const echoFb = ctx.createGain(); echoFb.gain.value = 0.32;
    const echoGain = ctx.createGain(); echoGain.gain.value = 0.22;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass'; echoFilter.frequency.value = 2400;
    echoSend = ctx.createGain(); echoSend.gain.value = 1;
    echoSend.connect(echo); echo.connect(echoFilter);
    echoFilter.connect(echoFb); echoFb.connect(echo);
    echoFilter.connect(echoGain); echoGain.connect(master);
  }
  function env(gain, t, peak, attack, decay){
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function tone(bus, type, f, t, peak, attack, decay, detune){
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    if(detune) osc.detune.value = detune;
    const gain = ctx.createGain();
    env(gain, t, peak, attack, decay);
    osc.connect(gain); gain.connect(bus);
    osc.start(t); osc.stop(t + attack + decay + 0.1);
    return gain;
  }
  function noiseHit(bus, t, peak, decay, filterType, filterFreq, q){
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    filter.Q.value = q || 0.8;
    const gain = ctx.createGain();
    env(gain, t, peak, 0.004, decay);
    src.connect(filter); filter.connect(gain); gain.connect(bus);
    src.start(t, Math.random() * 1.4);
    src.stop(t + decay + 0.1);
  }

  // ---- instruments ----
  function pluck(f, t, vel){
    const dur = 1.6;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const period = Math.max(2, Math.round(ctx.sampleRate / f));
    const ring = new Float32Array(period);
    for(let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0;
    for(let i = 0; i < len; i++){
      const cur = ring[idx];
      const next = ring[(idx + 1) % period];
      const val = (cur + next) * 0.5 * 0.996;
      ring[idx] = val;
      data[i] = cur * Math.pow(1 - i / len, 0.6);
      idx = (idx + 1) % period;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = vel;
    src.connect(gain); gain.connect(musicBus); gain.connect(verbSend);
    src.start(t);
  }
  function marimba(f, t, vel){
    tone(musicBus, 'sine', f, t, vel, 0.003, 0.5);
    tone(musicBus, 'sine', f * 4, t, vel * 0.22, 0.002, 0.12);
    tone(musicBus, 'triangle', f * 2, t, vel * 0.3, 0.002, 0.22);
  }
  function feltPiano(f, t, vel){
    tone(musicBus, 'triangle', f, t, vel, 0.006, 1.5);
    tone(musicBus, 'sine', f * 2, t, vel * 0.42, 0.005, 0.9);
    tone(musicBus, 'sine', f * 3, t, vel * 0.14, 0.004, 0.45);
    noiseHit(musicBus, t, vel * 0.1, 0.05, 'lowpass', 900, 0.6);
  }
  function warmBass(f, t, vel, dur){
    tone(musicBus, 'sine', f, t, vel, 0.02, dur);
    tone(musicBus, 'triangle', f * 2, t, vel * 0.24, 0.02, dur * 0.8);
  }
  function stringPad(freqs, t, dur, vel){
    for(const f of freqs){
      for(const det of [-6, 0, 6]){
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = f;
        osc.detune.value = det;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(500, t);
        filter.frequency.linearRampToValueAtTime(1150, t + dur * 0.5);
        filter.frequency.linearRampToValueAtTime(520, t + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(vel, t + dur * 0.32);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(filter); filter.connect(gain);
        gain.connect(musicBus); gain.connect(verbSend);
        osc.start(t); osc.stop(t + dur + 0.1);
      }
    }
  }
  function musicBox(f, t, vel){
    tone(musicBus, 'sine', f * 2, t, vel, 0.002, 1.3);
    tone(musicBus, 'sine', f * 4, t, vel * 0.3, 0.001, 0.5);
    const send = ctx.createGain(); send.gain.value = 0.7;
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = f * 2;
    const gain = ctx.createGain();
    env(gain, t, vel * 0.8, 0.002, 1.1);
    osc.connect(gain); gain.connect(send);
    send.connect(echoSend); send.connect(verbSend);
    osc.start(t); osc.stop(t + 1.3);
  }
  function flute(f, t, vel, dur){
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = f;
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(f * 0.006, t + dur * 0.6);
    vib.connect(vibGain); vibGain.connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vel, t + 0.09);
    gain.gain.setValueAtTime(vel, t + dur * 0.75);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(musicBus); gain.connect(verbSend);
    osc.start(t); osc.stop(t + dur + 0.1);
    vib.start(t); vib.stop(t + dur + 0.1);
    noiseHit(musicBus, t, vel * 0.14, dur * 0.7, 'bandpass', f * 2, 2.2);
  }
  function handDrum(t, vel, deep){
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(deep ? 118 : 168, t);
    osc.frequency.exponentialRampToValueAtTime(deep ? 62 : 96, t + 0.16);
    const gain = ctx.createGain();
    env(gain, t, vel, 0.003, 0.24);
    osc.connect(gain); gain.connect(musicBus);
    osc.start(t); osc.stop(t + 0.35);
    noiseHit(musicBus, t, vel * 0.22, 0.05, 'bandpass', 900, 1.1);
  }
  function brush(t, vel){
    noiseHit(musicBus, t, vel, 0.16, 'highpass', 5200, 0.7);
  }
  function clap(t, vel){
    for(let i = 0; i < 3; i++)
      noiseHit(musicBus, t + i * 0.018, vel, 0.07, 'bandpass', 1700, 1.6);
    noiseHit(musicBus, t + 0.055, vel * 0.8, 0.16, 'bandpass', 1500, 1.4);
  }
  function bell(f, t, vel){
    tone(sfxBus, 'sine', f, t, vel, 0.002, 1.8);
    tone(sfxBus, 'sine', f * 2.76, t, vel * 0.4, 0.002, 0.9);
    tone(sfxBus, 'sine', f * 5.4, t, vel * 0.14, 0.001, 0.4);
  }

  // ---- generative score ----
  let melodyDegree = 4;
  function scheduleStep(s, t){
    const score = SCALES[seasonKey()];
    const night = isNight();
    const festival = isFestival();
    const bar = Math.floor(s / 16) % 4;
    const chord = score.chords[bar];
    const beat = s % 16;
    const stepDur = 60 / score.bpm / 4;
    if(beat === 0){
      stringPad(chord.map(n => freq(score.root, n)),
        t, stepDur * 16, night ? 0.028 : 0.042);
      warmBass(freq(score.root, chord[0] - 12), t,
        night ? 0.16 : 0.24, stepDur * 7);
    }
    if(beat === 8)
      warmBass(freq(score.root, chord[0] - 5), t,
        night ? 0.12 : 0.18, stepDur * 6);
    if(!night && beat % 4 === 2)
      pluck(freq(score.root, chord[beat / 2 % 3] + 12), t, 0.16);
    if(!night && beat % 8 === 6)
      marimba(freq(score.root, chord[2] + 12), t, 0.13);
    const density = night ? 0.34 : festival ? 0.78 : 0.58;
    if(Math.random() < density && beat % 2 === 0){
      const move = [0, 1, -1, 2, -2, 1, 0, 3][Math.floor(Math.random() * 8)];
      melodyDegree = Math.max(0, Math.min(9, melodyDegree + move));
      const octave = Math.floor(melodyDegree / 5);
      const note = score.mode[melodyDegree % 5] + octave * 12 + 12;
      const f = freq(score.root, note);
      if(night) musicBox(f, t, 0.15);
      else if(beat % 8 === 0) flute(f, t, 0.11, stepDur * 5);
      else if(Math.random() < 0.5) feltPiano(f, t, 0.17);
      else pluck(f, t, 0.2);
    }
    if(!night){
      if(beat % 8 === 0) handDrum(t, festival ? 0.3 : 0.18, true);
      if(beat % 8 === 4) handDrum(t, festival ? 0.24 : 0.13, false);
      if(beat % 4 === 2) brush(t, 0.05);
      if(festival && beat % 4 === 0) clap(t, 0.13);
      if(festival && beat === 14) bell(freq(score.root, 24), t, 0.1);
    }
    if(night && beat === 0 && Math.random() < 0.4)
      bell(freq(score.root, 19), t, 0.05);
  }
  function scheduler(){
    if(!ctx) return;
    const score = SCALES[seasonKey()];
    const stepDur = 60 / score.bpm / 4 * (isNight() ? 1.35 : 1);
    while(nextNoteTime < ctx.currentTime + 0.32){
      scheduleStep(step, nextNoteTime);
      nextNoteTime += stepDur;
      step += 1;
    }
  }

  // ---- ambience ----
  function rainLayer(t, heavy){
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = heavy ? 2600 : 1700;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(heavy ? 0.16 : 0.09, t + 1.2);
    gain.gain.setValueAtTime(heavy ? 0.16 : 0.09, t + 5.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 7);
    src.connect(filter); filter.connect(gain); gain.connect(ambBus);
    src.start(t); src.stop(t + 7.2);
    for(let i = 0; i < (heavy ? 26 : 12); i++)
      noiseHit(ambBus, t + Math.random() * 6, 0.028, 0.05,
        'bandpass', 2400 + Math.random() * 2200, 3);
  }
  function thunder(t){
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    src.playbackRate.value = 0.32;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 220;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.34, t + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.1, t + 1.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    src.connect(filter); filter.connect(gain); gain.connect(ambBus);
    src.start(t); src.stop(t + 3);
  }
  function windGust(t){
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    src.playbackRate.value = 0.55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(320, t);
    filter.frequency.linearRampToValueAtTime(760, t + 1.8);
    filter.frequency.linearRampToValueAtTime(300, t + 3.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.07, t + 1.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
    src.connect(filter); filter.connect(gain); gain.connect(ambBus);
    src.start(t); src.stop(t + 4);
  }
  function streamBurble(t){
    for(let i = 0; i < 9; i++){
      const f = 620 + Math.random() * 780;
      tone(ambBus, 'sine', f, t + i * 0.22 + Math.random() * 0.1,
        0.016, 0.01, 0.14);
    }
    noiseHit(ambBus, t, 0.02, 2.2, 'bandpass', 1900, 0.7);
  }
  function birdChirp(t, base){
    const notes = 2 + Math.floor(Math.random() * 4);
    for(let i = 0; i < notes; i++){
      const f = base * (1 + Math.random() * 0.22);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const at = t + i * 0.14;
      osc.frequency.setValueAtTime(f, at);
      osc.frequency.exponentialRampToValueAtTime(f * 1.32, at + 0.05);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, at + 0.11);
      const gain = ctx.createGain();
      env(gain, at, 0.045, 0.012, 0.1);
      osc.connect(gain); gain.connect(ambBus); gain.connect(verbSend);
      osc.start(at); osc.stop(at + 0.24);
    }
  }
  function cricket(t){
    for(let i = 0; i < 7; i++)
      tone(ambBus, 'sine', 4300 + Math.random() * 300,
        t + i * 0.09, 0.014, 0.004, 0.045);
  }
  function frog(t){
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(148, t);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 520;
    const gain = ctx.createGain();
    env(gain, t, 0.05, 0.01, 0.2);
    osc.connect(filter); filter.connect(gain); gain.connect(ambBus);
    osc.start(t); osc.stop(t + 0.3);
  }
  function owl(t){
    for(const off of [0, 0.42]){
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, t + off);
      osc.frequency.exponentialRampToValueAtTime(349, t + off + 0.3);
      const gain = ctx.createGain();
      env(gain, t + off, 0.05, 0.05, 0.32);
      osc.connect(gain); gain.connect(ambBus); gain.connect(verbSend);
      osc.start(t + off); osc.stop(t + off + 0.5);
    }
  }
  function beeHum(t){
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(196, t);
    osc.frequency.linearRampToValueAtTime(233, t + 0.7);
    osc.frequency.linearRampToValueAtTime(185, t + 1.4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 880;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.02, t + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(filter); filter.connect(gain); gain.connect(ambBus);
    osc.start(t); osc.stop(t + 1.6);
  }
  function ambienceTick(){
    if(!ctx || muted) return;
    const t = ctx.currentTime + 0.05;
    const weather = weatherKey();
    const night = isNight();
    const season = seasonKey();
    if(weather === 'rain' || weather === 'storm') rainLayer(t, weather === 'storm');
    if(weather === 'storm' && Math.random() < 0.5) thunder(t + 0.4);
    if(weather === 'wind' || Math.random() < 0.24) windGust(t);
    streamBurble(t);
    if(!night && weather !== 'storm'){
      birdChirp(t + Math.random() * 2, 2400 + Math.random() * 900);
      if(Math.random() < 0.6) birdChirp(t + 2.6, 3100);
      if(season === 'spring' || season === 'summer') beeHum(t + 1.2);
    }
    if(night){
      cricket(t + Math.random());
      if(Math.random() < 0.45) owl(t + 1.6);
      if(season === 'summer' && Math.random() < 0.6) frog(t + 2.4);
    }
    if(season === 'winter' && Math.random() < 0.3) windGust(t + 2);
  }

  // ---- 64 named sound effects ----
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  let comboStep = 0;
  const SFX = {
    till(t){ noiseHit(sfxBus,t,.3,.16,'lowpass',420,.8);
             tone(sfxBus,'sine',74,t,.24,.004,.18); },
    plant(t){ tone(sfxBus,'sine',520,t,.16,.004,.12);
              tone(sfxBus,'sine',780,t+.07,.13,.004,.16); },
    water(t){ for(let i=0;i<7;i++)
              noiseHit(sfxBus,t+i*.07,.09,.12,'bandpass',1500+i*160,1.4); },
    harvest(t){ const n=PENTA[Math.min(comboStep++,PENTA.length-1)];
              marimba(freq(523.25,n),t,.24);
              noiseHit(sfxBus,t,.1,.08,'highpass',3600,.8); },
    harvestGold(t){ [0,4,7,12].forEach((n,i)=>
              bell(freq(784,n),t+i*.07,.14)); },
    sparkle(t){ [24,28,31,36,40].forEach((n,i)=>
              musicBox(freq(523.25,n),t+i*.06,.13)); },
    sell(t){ [1318,1568,2093].forEach((f,i)=>
              tone(sfxBus,'sine',f,t+i*.055,.13,.003,.34)); },
    buy(t){ tone(sfxBus,'sine',988,t,.14,.003,.2);
            tone(sfxBus,'sine',1318,t+.08,.13,.003,.3); },
    coinRain(t){ for(let i=0;i<14;i++)
              tone(sfxBus,'sine',1568+Math.random()*1400,
                t+i*.045,.07,.002,.22); },
    error(t){ tone(sfxBus,'square',196,t,.07,.004,.16);
              tone(sfxBus,'square',185,t+.13,.07,.004,.2); },
    click(t){ noiseHit(sfxBus,t,.12,.04,'bandpass',2100,2); },
    openPanel(t){ pluck(659.25,t,.14); pluck(987.77,t+.06,.11); },
    closePanel(t){ pluck(987.77,t,.1); pluck(659.25,t+.06,.12); },
    pageTurn(t){ noiseHit(sfxBus,t,.13,.22,'bandpass',1100,.7); },
    letter(t){ noiseHit(sfxBus,t,.1,.16,'bandpass',1500,.8);
              bell(1174.66,t+.12,.09); },
    questDone(t){ [523.25,659.25,783.99,1046.5].forEach((f,i)=>
              feltPiano(f,t+i*.09,.2)); },
    levelUp(t){ [392,523.25,659.25,783.99,1046.5,1318.5]
              .forEach((f,i)=>bell(f,t+i*.08,.13)); },
    deed(t){ bell(880,t,.16); bell(1174.66,t+.14,.15);
              bell(1567.98,t+.28,.13); },
    festival(t){ [0,4,7,12,16,19,24].forEach((n,i)=>
              bell(freq(523.25,n),t+i*.1,.13));
              for(let i=0;i<6;i++) clap(t+.2+i*.22,.1); },
    lantern(t){ musicBox(1046.5,t,.16); musicBox(1318.5,t+.22,.14);
              musicBox(1567.98,t+.44,.12); },
    sleep(t){ stringPad([261.63,329.63,392],t,2.2,.05);
              musicBox(523.25,t+.5,.1); },
    wake(t){ birdChirp(t,2800); feltPiano(523.25,t+.25,.16);
              feltPiano(783.99,t+.45,.15); },
    seasonTurn(t){ stringPad([220,261.63,329.63,440],t,3,.055);
              [0,3,7,12].forEach((n,i)=>pluck(freq(440,n),t+.3+i*.16,.15)); },
    rainStart(t){ rainLayer(t,false); },
    thunderClap(t){ thunder(t); },
    splash(t){ noiseHit(sfxBus,t,.24,.3,'bandpass',900,.9);
              tone(sfxBus,'sine',320,t,.1,.005,.2); },
    fishBite(t){ tone(sfxBus,'sine',880,t,.14,.003,.1);
              tone(sfxBus,'sine',1174.66,t+.09,.15,.003,.16); },
    fishCatch(t){ [659.25,783.99,987.77].forEach((f,i)=>
              marimba(f,t+i*.07,.2)); noiseHit(sfxBus,t,.14,.2,'bandpass',1100,1); },
    forage(t){ pluck(587.33,t,.17); pluck(880,t+.08,.15);
              noiseHit(sfxBus,t,.07,.14,'highpass',4200,.8); },
    cook(t){ for(let i=0;i<10;i++)
              noiseHit(sfxBus,t+i*.09,.06,.08,'bandpass',2600+Math.random()*1200,2.4); },
    eat(t){ [392,493.88,587.33].forEach((f,i)=>
              tone(sfxBus,'triangle',f,t+i*.1,.15,.005,.24)); },
    gift(t){ bell(1046.5,t,.13); bell(1318.5,t+.12,.12);
              pluck(783.99,t+.24,.14); },
    heart(t){ tone(sfxBus,'sine',659.25,t,.13,.004,.22);
              tone(sfxBus,'sine',987.77,t+.11,.13,.004,.3); },
    hen(t){ for(let i=0;i<3;i++){
              const f=720+Math.random()*160;
              tone(sfxBus,'square',f,t+i*.13,.045,.003,.07); } },
    cow(t){ const o=ctx.createOscillator(); o.type='sawtooth';
              o.frequency.setValueAtTime(146,t);
              o.frequency.linearRampToValueAtTime(110,t+.55);
              const fl=ctx.createBiquadFilter(); fl.type='lowpass';
              fl.frequency.value=640;
              const g=ctx.createGain(); env(g,t,.11,.05,.6);
              o.connect(fl); fl.connect(g); g.connect(sfxBus);
              o.start(t); o.stop(t+.75); },
    sheep(t){ for(let i=0;i<5;i++)
              tone(sfxBus,'square',392+((i%2)?26:-18),t+i*.07,.04,.004,.06); },
    goat(t){ for(let i=0;i<6;i++)
              tone(sfxBus,'square',523+((i%2)?34:-22),t+i*.055,.04,.003,.05); },
    pig(t){ tone(sfxBus,'square',196,t,.08,.004,.1);
              tone(sfxBus,'square',174,t+.14,.08,.004,.12); },
    duck(t){ for(let i=0;i<2;i++){
              const o=ctx.createOscillator(); o.type='sawtooth';
              o.frequency.setValueAtTime(392,t+i*.2);
              o.frequency.exponentialRampToValueAtTime(262,t+i*.2+.14);
              const fl=ctx.createBiquadFilter(); fl.type='bandpass';
              fl.frequency.value=1100; fl.Q.value=2;
              const g=ctx.createGain(); env(g,t+i*.2,.09,.004,.16);
              o.connect(fl); fl.connect(g); g.connect(sfxBus);
              o.start(t+i*.2); o.stop(t+i*.2+.24); } },
    horse(t){ for(let i=0;i<4;i++)
              noiseHit(sfxBus,t+i*.16,.16,.07,'lowpass',520,.9); },
    rabbit(t){ tone(sfxBus,'sine',1174.66,t,.07,.003,.08);
              tone(sfxBus,'sine',1396.91,t+.09,.06,.003,.1); },
    alpaca(t){ tone(sfxBus,'triangle',587.33,t,.1,.01,.34);
              tone(sfxBus,'triangle',554.37,t+.3,.09,.01,.4); },
    donkey(t){ tone(sfxBus,'sawtooth',233,t,.07,.01,.34);
              tone(sfxBus,'sawtooth',311,t+.38,.07,.01,.42); },
    turkey(t){ for(let i=0;i<7;i++)
              tone(sfxBus,'square',440+Math.random()*120,t+i*.06,.04,.003,.05); },
    catPurr(t){ for(let i=0;i<12;i++)
              tone(sfxBus,'sine',58,t+i*.09,.13,.01,.07); },
    catMeow(t){ const o=ctx.createOscillator(); o.type='sine';
              o.frequency.setValueAtTime(740,t);
              o.frequency.linearRampToValueAtTime(988,t+.16);
              o.frequency.linearRampToValueAtTime(622,t+.38);
              const g=ctx.createGain(); env(g,t,.11,.03,.42);
              o.connect(g); g.connect(sfxBus);
              o.start(t); o.stop(t+.55); },
    dogBark(t){ for(const off of [0,.24]){
              noiseHit(sfxBus,t+off,.2,.09,'bandpass',760,1.3);
              tone(sfxBus,'square',294,t+off,.07,.003,.09); } },
    dogDig(t){ for(let i=0;i<6;i++)
              noiseHit(sfxBus,t+i*.09,.13,.07,'lowpass',600,.8); },
    beeSwarm(t){ beeHum(t); beeHum(t+.5); },
    crow(t){ for(let i=0;i<2;i++)
              tone(sfxBus,'sawtooth',622,t+i*.22,.05,.004,.16); },
    scarecrow(t){ noiseHit(sfxBus,t,.12,.3,'bandpass',700,.8);
              pluck(440,t+.1,.12); },
    fertilize(t){ noiseHit(sfxBus,t,.14,.24,'bandpass',1300,1);
              tone(sfxBus,'sine',659.25,t+.14,.1,.004,.2); },
    sprinkler(t){ for(let i=0;i<12;i++)
              noiseHit(sfxBus,t+i*.06,.05,.06,'bandpass',2300,2.6); },
    expand(t){ handDrum(t,.3,true); handDrum(t+.22,.24,false);
              [0,4,7,12].forEach((n,i)=>bell(freq(523.25,n),t+.3+i*.1,.12)); },
    upgrade(t){ [440,554.37,659.25,880].forEach((f,i)=>
              marimba(f,t+i*.07,.19)); },
    greenhouse(t){ bell(987.77,t,.1); bell(1318.5,t+.16,.09);
              noiseHit(sfxBus,t,.05,.3,'highpass',5200,.7); },
    seedBank(t){ [1318.5,1046.5,1318.5,1567.98].forEach((f,i)=>
              tone(sfxBus,'sine',f,t+i*.07,.1,.003,.26)); },
    compost(t){ noiseHit(sfxBus,t,.16,.34,'lowpass',480,.8);
              tone(sfxBus,'sine',98,t,.16,.005,.3); },
    preserve(t){ bell(1174.66,t,.11); noiseHit(sfxBus,t+.1,.08,.1,'bandpass',1900,2);
              bell(1567.98,t+.2,.1); },
    errand(t){ pluck(659.25,t,.16); pluck(783.99,t+.09,.15);
              pluck(1046.5,t+.18,.16); },
    ribbon(t){ [783.99,987.77,1174.66,1567.98].forEach((f,i)=>
              bell(f,t+i*.09,.13)); },
    photo(t){ noiseHit(sfxBus,t,.18,.045,'highpass',3400,1);
              noiseHit(sfxBus,t+.09,.12,.04,'highpass',2800,1); },
    pause(t){ tone(sfxBus,'sine',440,t,.09,.004,.2); },
    resume(t){ tone(sfxBus,'sine',659.25,t,.09,.004,.2); },
    footstep(t){ noiseHit(sfxBus,t,.07,.06,'lowpass',700,.9); },
    door(t){ noiseHit(sfxBus,t,.12,.18,'bandpass',520,1.2);
              tone(sfxBus,'sine',147,t+.05,.1,.004,.2); },
    bellTower(t){ bell(392,t,.2); bell(392,t+.8,.17); bell(523.25,t+1.6,.15); },
  };
  function playSfx(name){
    if(!ctx || muted || !SFX[name]) return false;
    SFX[name](ctx.currentTime + 0.01);
    return true;
  }
  function resetCombo(){ comboStep = 0; }

  function start(){
    if(started){ if(ctx && ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ctx = new AC();
    makeNoise();
    makeImpulse();
    buildChain();
    started = true;
    nextNoteTime = ctx.currentTime + 0.12;
    step = 0;
    timer = setInterval(scheduler, 90);
    ambienceTick();
    ambTimer = setInterval(ambienceTick, 6500);
  }
  function toggleMute(){
    muted = !muted;
    if(master) master.gain.value = muted ? 0 : 0.9;
    return muted;
  }
  document.addEventListener('pointerdown', start, { passive: true });
  document.addEventListener('keydown', event => {
    start();
    if(event.key === 'n' || event.key === 'N') toggleMute();
  });
  window.EmberAudio = {
    start, playSfx, resetCombo, toggleMute,
    sfxNames: Object.keys(SFX),
    instruments: ['plucked string','marimba','felt piano',
      'warm bass','string pad','music box','flute',
      'hand drum','brush'],
    scores: Object.keys(SCALES),
    get started(){ return started; },
    get muted(){ return muted; },
  };
})();
