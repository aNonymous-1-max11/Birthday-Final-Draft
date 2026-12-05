// Vault: Hall of Fame tersimpan di dalam brankas. Perlu kode akses dulu sebelum pintunya terbuka.
(() => {
  const KODE = '2010';        // <-- GANTI kode vault di sini (angka saja)
  const PETUNJUK = 'Tahun Berapa?';        // <-- isi kalau mau kasih petunjuk
  const $ = id => document.getElementById(id);
  const hall = $('hallOfFame'), vault = $('vault');
  if (!hall || !vault) return;
  const door = $('vaultDoor'), panel = $('vPanel'), pad = $('vPad'), l1 = $('vL1'), l2 = $('vL2');
  $('vHint').textContent = PETUNJUK;
  let buf = '', busy = false, opened = false;
  const beep = (...a) => window.keypadBeep && window.keypadBeep(...a);
  const lcd = (a, b) => { l1.textContent = a; l2.textContent = b; };
  const render = () => buf ? lcd('CODE', [...KODE].map((_, i) => i < buf.length ? '*' : '_').join(' ')) : lcd('VAULT', 'LOCKED');
  for (let i = 0; i < 12; i++) { const b = document.createElement('i'); b.className = 'bolt'; b.style.setProperty('--a', i * 30 + 'deg'); door.appendChild(b); }

  function check() {
    if (busy) return;
    busy = true;
    if (buf === KODE) {
      try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}   // masuk layar penuh saat kode benar
      vault.classList.add('ok'); lcd('ACCESS', 'GRANTED'); beep(880, .12); setTimeout(() => beep(1320, .2), 130);
      setTimeout(() => vault.classList.add('unlock'), 700);   // roda berputar, baut ditarik
      setTimeout(() => vault.classList.add('open'), 2200);    // pintu brankas terayun
      setTimeout(() => vault.classList.add('gone'), 3300);
      setTimeout(() => { opened = true; window.hofLocked = false; vault.classList.remove('on'); }, 4300);
    } else {
      vault.classList.add('bad'); panel.classList.add('shake'); lcd('ACCESS', 'DENIED'); beep(160, .3, .06);
      setTimeout(() => { panel.classList.remove('shake'); vault.classList.remove('bad'); buf = ''; render(); busy = false; }, 1000);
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
    b.addEventListener('click', () => press(k));
    pad.appendChild(b);
  });
  document.addEventListener('keydown', e => {
    if (opened || !vault.classList.contains('on') || document.getElementById('gate')) return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('del');
    else if (e.key === '*') press('clr');
    else if (e.key === 'Enter' || e.key === '#') press('ok');
  });
  $('vClose').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); $('hofClose').click(); });

  // Brankas muncul tiap Hall of Fame dibuka, sampai kodenya benar (sekali per kunjungan)
  new MutationObserver(() => {
    if (opened) return;
    if (hall.classList.contains('hof-visible')) { buf = ''; busy = false; vault.className = 'vault on'; window.hofLocked = true; render(); }
    else { vault.className = 'vault'; window.hofLocked = false; }
  }).observe(hall, { attributes: true, attributeFilter: ['class'] });
})();
