// Security check: keypad ala panel pintu stasiun luar angkasa. Masukkan kode, tekan # untuk konfirmasi.
(() => {
  const KODE = '1112';        // <-- GANTI kode akses di sini (angka saja)
  const PETUNJUK = 'Aku Lahir Tanggal Berapa? Bulan Berapa?';        // <-- isi kalau mau kasih petunjuk, misalnya 'tanggal lahir'
  const gate = document.getElementById('gate');
  if (!gate) return;
  gate.dataset.ready = '1';
  document.body.classList.add('locked');
  const panel = document.getElementById('gatePanel'), pad = document.getElementById('gatePad'),
        l1 = document.getElementById('gateL1'), l2 = document.getElementById('gateL2');
  document.getElementById('gateHint').textContent = PETUNJUK;
  let buf = '', busy = false, ac;

  function beep(f, d = .06, v = .04) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(ac.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  window.keypadBeep = beep;
  const lcd = (a, b) => { l1.textContent = a; l2.textContent = b; };
  function render() {
    if (!buf) return lcd('ENTER', 'CODE');
    lcd('CODE', [...KODE].map((_, i) => i < buf.length ? '*' : '_').join(' '));
  }

  function check() {
    if (busy) return;
    busy = true;
    if (buf === KODE) {
      gate.classList.add('ok'); lcd('ACCESS', 'GRANTED'); beep(880, .12); setTimeout(() => beep(1320, .2), 130);
      setTimeout(() => { gate.classList.add('open'); if (window.doorSfx) window.doorSfx(1); }, 800);
      setTimeout(() => { gate.remove(); document.body.classList.remove('locked'); scrollTo(0, 0); }, 2300);
    } else {
      gate.classList.add('bad'); panel.classList.add('shake'); lcd('ACCESS', 'DENIED'); beep(160, .3, .06);
      setTimeout(() => { panel.classList.remove('shake'); gate.classList.remove('bad'); buf = ''; render(); busy = false; }, 1000);
    }
  }
  function press(k) {
    if (busy) return;
    if (k === 'ok') return check();
    if (k === 'clr') { buf = ''; beep(440); }
    else if (k === 'del') { buf = buf.slice(0, -1); beep(440); }
    else if (buf.length < KODE.length) { buf += k; beep(660); }
    render();
    if (buf.length === KODE.length) setTimeout(check, 300);
  }

  ['1','2','3','4','5','6','7','8','9','clr','0','ok'].forEach(k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gate-key' + (isNaN(k) ? ' fn' : '');
    b.textContent = k === 'clr' ? '*' : k === 'ok' ? '#' : k;
    b.setAttribute('aria-label', k === 'clr' ? 'clear' : k === 'ok' ? 'enter' : k);
    b.addEventListener('click', () => press(k));
    pad.appendChild(b);
  });
  document.addEventListener('keydown', e => {
    if (!gate.isConnected) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
    else if (e.key === '*') press('clr');
    else if (e.key === 'Enter' || e.key === '#') press('ok');
  });
  render();
})();
