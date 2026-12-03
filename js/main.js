/* COSMOS 우주과학 홈페이지 — 공용 스크립트
   규칙은 ../스타일.md 참고. 해당 요소가 없는 페이지에서는 각 기능이 그냥 넘어갑니다. */

/* ── 1. 문제 카드 채점 ─────────────────────────────── */
(function(){
  const quizzes = document.querySelectorAll('.quiz');
  if (!quizzes.length) return;

  let correct = 0;
  const total = quizzes.length;

  quizzes.forEach(function(quiz){
    const right = Number(quiz.dataset.answer);
    const btns  = quiz.querySelectorAll('.choices button');

    btns.forEach(function(btn, i){
      btn.addEventListener('click', function(){
        if (quiz.dataset.done) return;
        quiz.dataset.done = '1';

        btns.forEach(function(b, j){
          if (j === right) b.classList.add('ok');
          else if (j === i) b.classList.add('no');
          b.disabled = true;
        });
        quiz.querySelector('.answer').classList.add('show');

        if (i === right) correct++;
        if (window.SFX) SFX.play(i === right ? 'correct' : 'wrong');
        const line = document.getElementById('scoreline');
        const big  = document.getElementById('scorebig');
        if (line) line.textContent = correct + ' / ' + total;
        if (big)  big.textContent  = Math.round(correct / total * 100) + '점';

        // 슬라이드형 팝업에 "답했다"고 알려 줍니다
        document.dispatchEvent(new CustomEvent('quiz:answered', {
          detail: { quiz: quiz, correct: i === right, score: correct, total: total }
        }));
      });
    });
  });

  // 다시 풀기: 모든 문제를 처음 상태로 되돌립니다
  document.addEventListener('quiz:reset', function(){
    correct = 0;
    quizzes.forEach(function(quiz){
      delete quiz.dataset.done;
      quiz.querySelector('.answer').classList.remove('show');
      quiz.querySelectorAll('.choices button').forEach(function(b){
        b.classList.remove('ok', 'no');
        b.disabled = false;
      });
    });
    const line = document.getElementById('scoreline');
    const big  = document.getElementById('scorebig');
    if (line) line.textContent = '0 / ' + total;
    if (big)  big.textContent  = '0점';
  });
})();

/* ── 2. 지구형 / 목성형 전환 ───────────────────────── */
(function(){
  const seg = document.querySelector('.seg');
  if (!seg) return;

  const cards = document.querySelectorAll('.planet-grid .planet');
  const desc  = document.getElementById('segDesc');
  const texts = {
    all:         '태양과 여덟 행성, 그리고 그 사이의 소행성대까지 모두 보여 줍니다.',
    terrestrial: '지구형 행성 — 수성·금성·지구·화성. 단단한 땅을 가진 작고 무거운 행성들입니다.',
    jovian:      '목성형 행성 — 목성·토성·천왕성·해왕성. 주로 기체와 얼음으로 된 거대한 행성들입니다.'
  };

  function apply(filter){
    cards.forEach(function(card){
      const g = card.dataset.group;
      card.hidden = !((filter === 'all') || (g === filter) || (g === 'sun'));
    });
    if (desc) desc.textContent = texts[filter] || texts.all;
  }

  seg.querySelectorAll('.seg-btn').forEach(function(btn){
    btn.addEventListener('click', function(){
      seg.querySelectorAll('.seg-btn').forEach(function(b){ b.classList.remove('on'); });
      btn.classList.add('on');
      apply(btn.dataset.filter);
    });
  });
})();

/* ── 3. 행성 카드 클릭 → 가운데 문제 팝업 (슬라이드형) ── */
(function(){
  const modal = document.getElementById('quizModal');
  if (!modal) return;

  const title   = document.getElementById('modalTitle');
  const sub     = document.getElementById('modalSub');
  const slides  = Array.prototype.slice.call(modal.querySelectorAll('.quiz'));
  const result  = document.getElementById('quizResult');
  const dotsBox = document.getElementById('quizDots');
  const stepLbl = document.getElementById('stepLabel');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const retry   = document.getElementById('retryBtn');
  const total   = slides.length;

  let idx = 0;          // 지금 보고 있는 문제 번호 (0부터)
  let opener = null;    // 팝업을 연 카드 (닫을 때 초점을 돌려줌)
  let score = 0;        // 맞힌 개수

  // 진행 점 만들기
  slides.forEach(function(){ dotsBox.appendChild(document.createElement('i')); });
  const dots = dotsBox.querySelectorAll('i');

  function answered(i){ return !!slides[i].dataset.done; }

  function render(){
    const done = idx >= total;                 // 결과 화면인지

    slides.forEach(function(s, i){ s.hidden = done || i !== idx; });
    if (result) result.hidden = !done;

    dots.forEach(function(d, i){
      d.classList.toggle('on', !done && i === idx);
      d.classList.toggle('done', answered(i) && !(!done && i === idx));
    });

    stepLbl.textContent = done ? '완료' : (idx + 1) + ' / ' + total;
    prevBtn.disabled = idx === 0;
    prevBtn.hidden   = done;
    nextBtn.hidden   = done;

    if (done) showResult();

    if (!done){
      const last = idx === total - 1;
      nextBtn.textContent = last ? '결과 보기 →' : '다음 문제 →';
      nextBtn.disabled = !answered(idx);       // 풀어야 넘어갈 수 있음
    }
  }

  function showResult(){
    const badge = document.getElementById('resultBadge');
    const t     = document.getElementById('resultTitle');
    const txt   = document.getElementById('resultText');
    if (score === total)        { badge.textContent='🎉'; t.textContent='다 맞혔어요!';      txt.textContent='태양계를 제대로 이해했네요.'; }
    else if (score >= total/2)  { badge.textContent='🌙'; t.textContent='잘했어요!';        txt.textContent='틀린 문제의 해설을 한 번 더 읽어 보세요.'; }
    else                        { badge.textContent='🔭'; t.textContent='다시 한 번 볼까요?'; txt.textContent='행성 카드를 보고 다시 도전해 보세요.'; }
  }

  // 답을 고르면 다음 버튼이 열립니다
  document.addEventListener('quiz:answered', function(e){
    if (slides.indexOf(e.detail.quiz) === -1) return;
    score = e.detail.score;
    render();
  });

  nextBtn.addEventListener('click', function(){
    if (idx < total) { idx++; if (window.SFX) SFX.play('next'); render(); }
  });
  prevBtn.addEventListener('click', function(){ if (idx > 0) { idx--; render(); } });

  if (retry){
    retry.addEventListener('click', function(){
      document.dispatchEvent(new CustomEvent('quiz:reset'));  // 답·해설·점수 초기화
      score = 0;
      idx = 0;                                                // 1번 문제 화면으로
      render();
    });
  }

  function open(name){
    title.textContent = name ? name + ' — 태양계 문제' : '태양계 문제';
    sub.textContent   = '한 문제씩 풀면 다음으로 넘어갑니다.';
    modal.hidden = false;
    document.body.classList.add('modal-open');
    render();
    const x = modal.querySelector('.modal-x');
    if (x) x.focus();
  }
  function close(){
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (opener) opener.focus();
  }

  document.querySelectorAll('.planet.pickable').forEach(function(card){
    function fire(){
      opener = card;
      if (window.SFX) SFX.play('open');        // 효과음
      card.classList.add('pulse');             // 카드가 한 번 반짝입니다
      setTimeout(function(){ card.classList.remove('pulse'); }, 450);
      const h = card.querySelector('h3');
      open(h ? h.textContent.trim() : '');
    }
    card.addEventListener('click', fire);
    card.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(); }
    });
  });

  modal.querySelectorAll('[data-close]').forEach(function(el){
    el.addEventListener('click', close);
  });
  document.addEventListener('keydown', function(e){
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' && !nextBtn.disabled && !nextBtn.hidden) nextBtn.click();
    if (e.key === 'ArrowLeft'  && !prevBtn.disabled && !prevBtn.hidden) prevBtn.click();
  });
})();

/* ── 4. 효과음 켜기 / 끄기 ─────────────────────────── */
(function(){
  const btn = document.getElementById('sfxToggle');
  if (!btn || !window.SFX) return;

  function paint(){
    const on = SFX.isOn();
    btn.textContent = on ? '🔊 효과음' : '🔇 효과음';
    btn.classList.toggle('off', !on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  paint();
  btn.addEventListener('click', function(){ SFX.toggle(); paint(); });
})();
