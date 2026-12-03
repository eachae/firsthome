/* COSMOS — 효과음(SFX)
   음원 파일 없이 브라우저가 직접 소리를 만들어 냅니다 (Web Audio API).
   인터넷이 끊긴 교실에서도 그대로 동작합니다.
   window.SFX.play('open' | 'correct' | 'wrong' | 'next') 로 사용합니다. */

window.SFX = (function(){
  let ctx = null;
  let on  = localStorage.getItem('cosmos-sfx') !== 'off';   // 기본값: 켜짐

  function audio(){
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();            // 클릭 이후에 깨어납니다
    return ctx;
  }

  // 음 하나 울리기
  function tone(opt){
    const c = audio();
    const t0 = c.currentTime + (opt.delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();

    osc.type = opt.type || 'sine';
    osc.frequency.setValueAtTime(opt.from, t0);
    if (opt.to) osc.frequency.exponentialRampToValueAtTime(opt.to, t0 + opt.dur);

    const vol = (opt.vol || 0.18);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);     // 아주 짧게 올리고
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opt.dur); // 부드럽게 끕니다

    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + opt.dur + 0.02);
  }

  // 별가루 같은 잔향 (짧은 노이즈)
  function sparkle(delay){
    const c = audio();
    const t0 = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * 0.25);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++){
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);  // 점점 사라지게
    }
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 5200; bp.Q.value = 1.2;
    const g = c.createGain(); g.gain.value = 0.09;
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t0);
  }

  const sounds = {
    // 행성 카드를 열 때: 위로 솟는 워프 소리 + 별가루
    open: function(){
      tone({ type:'sine',     from:220,  to:880,  dur:0.34, vol:0.16 });
      tone({ type:'triangle', from:440,  to:1760, dur:0.30, vol:0.07, delay:0.04 });
      sparkle(0.10);
    },
    // 다음 문제로 넘어갈 때: 짧은 '톡'
    next:    function(){ tone({ type:'sine', from:720, to:980, dur:0.10, vol:0.10 }); },
    // 정답: 두 음 올라가는 차임
    correct: function(){
      tone({ type:'sine', from:784,  dur:0.16, vol:0.16 });               // 솔
      tone({ type:'sine', from:1175, dur:0.26, vol:0.14, delay:0.11 });   // 레
      sparkle(0.12);
    },
    // 오답: 낮게 떨어지는 소리 (기죽지 않게 작고 부드럽게)
    wrong:   function(){ tone({ type:'triangle', from:300, to:150, dur:0.26, vol:0.12 }); }
  };

  return {
    play: function(name){
      if (!on || !sounds[name]) return;
      try { sounds[name](); } catch (e) { /* 소리를 못 내도 수업은 계속됩니다 */ }
    },
    isOn:   function(){ return on; },
    toggle: function(){
      on = !on;
      localStorage.setItem('cosmos-sfx', on ? 'on' : 'off');
      if (on) sounds.next();            // 켰을 때 한 번 들려 줍니다
      return on;
    }
  };
})();
