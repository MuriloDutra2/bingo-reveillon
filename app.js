(function () {
  const B = window.Bingo;
  const $ = (id) => document.getElementById(id);
  const KEY = 'bingo-reveillon';

  const state = { min: 1, max: 75, drawn: [], voice: true, host: true, seconds: 8 };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && B.validRange(saved.min, saved.max) && Array.isArray(saved.drawn)) Object.assign(state, saved);
    state.seconds = Math.max(5, state.seconds);
  } catch (e) { /* sem armazenamento: começa do zero */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ }
  }

  let timer = null;
  let wakeLock = null;

  /* ---------- voz ---------- */
  // Vozes "Natural" (Edge) e "Google" (Chrome) soam bem melhor que as antigas do sistema.
  function score(v) {
    return (/natural|neural/i.test(v.name) ? 8 : 0) + (/premium|enhanced|aprimorad/i.test(v.name) ? 4 : 0) +
      (/google|online/i.test(v.name) ? 2 : 0) + (/br/i.test(v.lang) ? 16 : 0);
  }

  function voices() {
    if (!window.speechSynthesis) return [];
    return speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang)).sort((a, b) => score(b) - score(a));
  }

  function currentVoice() {
    const list = voices();
    return list.find((v) => v.name === state.voiceName) || list[0] || null; // reserva
  }

  // A lista de vozes chega depois que a página abre.
  function fillVoices() {
    const list = voices();
    const select = $('voiceSelect');
    select.replaceChildren(new Option('Gravada (TTSMaker)', 'rec'),
      ...list.map((v) => new Option(v.name.replace(/^Microsoft /, ''), v.name)));
    select.value = useRecorded() || !list.length ? 'rec' : currentVoice().name;
    $('voicePicker').hidden = false;
  }

  function speak(text) {
    if (!state.voice || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const chosen = currentVoice();
    if (chosen) u.voice = chosen;
    u.lang = chosen ? chosen.lang : 'pt-BR';
    u.rate = state.host ? 1.15 : 0.95;
    u.pitch = state.host ? 1.1 : 1;
    speechSynthesis.speak(u);
  }

  const BORDOES = [
    'Ô loco, meu!', 'Olha a fera aí!', 'Quem sabe faz ao vivo!', 'Essa é pra você!',
    'Haja coração!', 'Se liga na bolinha!', 'É brincadeira, bicho!', 'Segura essa, galera!',
  ];
  let lastPhrase = -1;
  function phraseIndex() {
    let i;
    do { i = Math.floor(Math.random() * BORDOES.length); } while (i === lastPhrase);
    lastPhrase = i;
    return i;
  }

  // Gravações da pasta audios/. A voz do aparelho fica de reserva.
  const player = new Audio();
  let queue = [];
  const useRecorded = () => !state.voiceName || state.voiceName === 'rec';

  function stopSound() {
    queue = [];
    player.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  function playNext(text) {
    const clip = queue.shift();
    if (!clip) return;
    player.src = `audios/${clip}.mp3`;
    player.onended = () => playNext(text);
    player.play().catch((e) => { if (e.name !== 'AbortError') speak(text); });
  }

  function say(clips, text) {
    if (!state.voice) return;
    stopSound();
    if (!clips || !useRecorded()) return speak(text);
    queue = [...clips];
    playNext(text);
  }

  function announce(n) {
    const digits = n > 9 ? ` Repetindo: ${String(n).split('').join(', ')}.` : '';
    const letter = B.letterOf(n, state.min, state.max);
    const i = state.host ? phraseIndex() : -1;
    const text = `${i < 0 ? '' : BORDOES[i] + ' '}Letra ${letter}, número ${n}.${digits}`;
    // As gravações foram feitas para as colunas de 1 a 75.
    const recorded = n >= 1 && n <= 75 && letter === B.letterOf(n, 1, 75);
    say(recorded ? [...(i < 0 ? [] : [`bordao-${i + 1}`]), n] : null, text);
  }

  /* ---------- tela ---------- */
  function buildBoard() {
    const cols = B.columns(state.min, state.max);
    const board = $('board');
    board.innerHTML = '';
    board.style.setProperty('--per', cols[0].numbers.length);
    for (const col of cols) {
      const row = document.createElement('div');
      row.className = `board-row col-${col.letter}`;
      row.innerHTML = `<h2>${col.letter}</h2><div class="cells">${col.numbers
        .map((n) => `<span class="cell" data-n="${n}">${n}</span>`).join('')}</div>`;
      board.appendChild(row);
    }
  }

  function render(animate) {
    const { drawn, min, max } = state;
    const last = drawn.length ? drawn[drawn.length - 1] : null;
    const letter = last === null ? '' : B.letterOf(last, min, max);
    const total = max - min + 1;

    const ball = $('ball');
    ball.className = `ball col-${letter}`;
    if (animate) { void ball.offsetWidth; ball.classList.add('pop'); }
    $('ballLetter').textContent = letter;
    $('ballNumber').textContent = last === null ? '?' : last;

    $('status').textContent = !drawn.length ? 'Toque em Sortear para começar'
      : drawn.length === total ? 'Todos os números saíram!'
      : `${drawn.length} de ${total} sorteados`;

    $('recent').innerHTML = drawn.slice(-6, -1).reverse()
      .map((n) => `<li class="col-${B.letterOf(n, min, max)}">${n}</li>`).join('');

    const used = new Set(drawn);
    for (const cell of document.querySelectorAll('.cell')) {
      const n = Number(cell.dataset.n);
      cell.classList.toggle('on', used.has(n));
      cell.classList.toggle('last', n === last);
    }

    $('drawBtn').disabled = drawn.length === total;
    $('autoBtn').disabled = drawn.length === total;
    $('autoBtn').textContent = timer ? '⏸ Pausar' : '▶ Automático';
    $('repeatBtn').disabled = last === null;
    $('undoBtn').disabled = last === null;
    $('voiceBtn').textContent = state.voice ? '🔊 Voz ligada' : '🔇 Voz desligada';
    $('voiceBtn').setAttribute('aria-pressed', state.voice);
    $('hostBtn').textContent = state.host ? '🎤 Apresentador: sim' : '🎤 Apresentador: não';
    $('hostBtn').setAttribute('aria-pressed', state.host);
    $('seconds').value = state.seconds;
    $('secondsOut').textContent = state.seconds;
  }

  /* ---------- jogo ---------- */
  function drawOne() {
    const n = B.draw(state.min, state.max, state.drawn);
    if (n === null) return stopAuto();
    state.drawn.push(n);
    save();
    if (state.drawn.length === state.max - state.min + 1) stopAuto();
    render(true);
    announce(n);
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => { schedule(); drawOne(); }, state.seconds * 1000);
  }

  async function startAuto() {
    schedule();
    drawOne();
    render();
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* opcional */ }
  }

  function stopAuto() {
    clearTimeout(timer);
    timer = null;
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
    render();
  }

  function newRound() {
    stopAuto();
    state.drawn = [];
    save();
    render();
  }

  $('drawBtn').onclick = () => { if (timer) schedule(); drawOne(); };
  $('autoBtn').onclick = () => (timer ? stopAuto() : startAuto());
  $('repeatBtn').onclick = () => announce(state.drawn[state.drawn.length - 1]);
  $('undoBtn').onclick = () => { stopAuto(); state.drawn.pop(); save(); render(); };
  $('voiceBtn').onclick = () => {
    state.voice = !state.voice;
    if (!state.voice) stopSound();
    save();
    render();
  };
  $('voiceSelect').onchange = (e) => {
    state.voiceName = e.target.value;
    save();
    say([33], 'Letra N, número 33.');
  };
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = fillVoices;
  $('hostBtn').onclick = () => { state.host = !state.host; save(); render(); };
  $('seconds').oninput = (e) => {
    state.seconds = Number(e.target.value);
    if (timer) schedule();
    save();
    render();
  };
  $('fullBtn').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };
  $('newBtn').onclick = () => {
    if (!state.drawn.length || confirm('Começar uma rodada nova? Os números sorteados serão apagados.')) newRound();
  };

  /* ---------- conferência ---------- */
  $('checkBtn').onclick = () => {
    stopAuto();
    $('checkInput').value = '';
    $('checkResult').textContent = '';
    $('checkResult').className = '';
    $('checkDialog').showModal();
  };

  function verify() {
    const { hits, missing } = B.check($('checkInput').value, state.drawn);
    const out = $('checkResult');
    if (hits.length + missing.length === 0) {
      out.className = 'lose';
      out.textContent = 'Digite pelo menos um número.';
    } else if (missing.length) {
      out.className = 'lose';
      out.textContent = `Ainda não! Não saíram: ${missing.join(', ')}`;
    } else {
      out.className = 'win';
      out.textContent = `🎉 Todos os ${hits.length} números saíram!`;
      say(['bingo'], 'Bingo! Parabéns, fera!');
      celebrate($('checkDialog'));
    }
  }
  $('verifyBtn').onclick = verify;
  $('checkInput').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); verify(); } };

  /* ---------- intervalo ---------- */
  $('configBtn').onclick = () => {
    stopAuto();
    $('minInput').value = state.min;
    $('maxInput').value = state.max;
    $('configError').textContent = '';
    $('configDialog').showModal();
  };
  $('saveBtn').onclick = () => {
    const min = Number($('minInput').value);
    const max = Number($('maxInput').value);
    if (!B.validRange(min, max)) {
      $('configError').textContent = 'Use números de 0 a 200, com pelo menos 10 números no intervalo.';
      return;
    }
    if (min !== state.min || max !== state.max) {
      state.min = min;
      state.max = max;
      buildBoard();
      newRound();
    }
    $('configDialog').close();
  };

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || document.querySelector('dialog[open]')) return;
    if (e.target.closest('button, input')) return;
    e.preventDefault();
    $('drawBtn').click();
  });

  /* ---------- fogos ---------- */
  const fx = $('fx');
  const ctx = fx.getContext('2d');
  const COLORS = ['#ffc94d', '#ff4d8d', '#2ee6c8', '#9d7bff', '#ff8a4c', '#ffffff'];
  let sparks = [];
  let running = false;

  function burst() {
    const x = fx.width * (0.15 + Math.random() * 0.7);
    const y = fx.height * (0.1 + Math.random() * 0.45);
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 1 + Math.random() * 5;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 + Math.random() * 40, color });
    }
  }

  function frame() {
    ctx.clearRect(0, 0, fx.width, fx.height);
    sparks = sparks.filter((s) => s.life-- > 0);
    for (const s of sparks) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.05; s.vx *= 0.98; s.vy *= 0.98;
      ctx.globalAlpha = Math.min(1, s.life / 40);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, 4, 4);
    }
    running = sparks.length > 0;
    if (running) requestAnimationFrame(frame);
  }

  // Um <dialog> aberto fica acima de tudo, então o canvas entra nele para os fogos aparecerem.
  function celebrate(dialog) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (dialog || document.body).appendChild(fx);
    fx.width = innerWidth;
    fx.height = innerHeight;
    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        burst();
        if (!running) { running = true; requestAnimationFrame(frame); }
      }, i * 350);
    }
  }
  $('checkDialog').addEventListener('close', () => document.body.appendChild(fx));

  /* ---------- meia-noite ---------- */
  let wasCounting = false;
  function tick() {
    const now = new Date();
    const el = $('countdown');
    if (now.getMonth() === 0 && now.getDate() === 1) {
      el.textContent = `🎆 Feliz ${now.getFullYear()}! 🎆`;
      if (wasCounting) { celebrate(document.querySelector('dialog[open]')); say(['ano-novo'], 'Feliz ano novo!'); }
      wasCounting = false;
      return;
    }
    const s = Math.ceil((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000);
    const pad = (v) => String(v).padStart(2, '0');
    wasCounting = s <= 86400;
    el.textContent = wasCounting
      ? `Faltam ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)} para a meia-noite`
      : '';
  }

  buildBoard();
  fillVoices();
  render();
  tick();
  setInterval(tick, 1000);
})();
