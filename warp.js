// Warp of Time: terowongan waktu berisi 15–20 foto kenangan. Caption per foto: tulis di memori/caption.txt dengan format 'nomor: tulisan' (mis. '1: Liburan ke Bali'). Foto: memori/memori1.jpg … memori20.jpg (kalau kurang dari 15, sisanya jadi kartu kosong).
(() => {
  const G = window.gsap; if (!G) return;
  const MAX = 20, MIN = 15, CAP = { 1: 'Waktu kecil', 2: 'Masa TK', 3: 'Anak SD', 4: 'Masa SMP', 5: 'Sekarang, 16!' };   // ganti caption di sini, mis. CAP[6] = 'Liburan 2023'
  const css = document.createElement('style');
  css.textContent = `
#warp{position:fixed;inset:0;z-index:4000;display:none;opacity:0;overflow:hidden;background:#02040c;color:#eaf6ff;font-family:"Space Grotesk",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
#warp canvas{position:absolute;inset:0;width:100%;height:100%}
#warp .wp-stage{position:absolute;inset:0;perspective:700px;pointer-events:none}
#warp .wp-card{position:absolute;left:50%;top:50%;width:min(30vw,52vh);padding:8px 8px 6px;border-radius:10px;background:#f4f1ea;box-shadow:0 0 40px #7ad7ff66,0 12px 30px #0009;opacity:0;will-change:transform,opacity}
#warp .wp-card img,#warp .wp-card .ph{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:4px;background:linear-gradient(160deg,#2a3a63,#0b1224)}
#warp .wp-card .ph{display:grid;place-items:center;color:#9fd8ff;font-size:2rem}
#warp .wp-card.wp-hero{box-shadow:0 0 70px #ffd98aaa,0 0 150px #7ad7ff66,0 14px 40px #000b}
#warp .wp-card p{margin:6px 0 0;text-align:center;font-size:.72rem;letter-spacing:.14em;color:#2a2f3a}
#warp .wp-title{position:absolute;left:0;right:0;top:max(16px,env(safe-area-inset-top));text-align:center;letter-spacing:.5em;font-size:.8rem;opacity:.75;pointer-events:none;text-shadow:0 0 14px #6ceaff}
#warp .wp-end{position:absolute;left:0;right:0;bottom:22%;text-align:center;letter-spacing:.3em;font-size:clamp(.9rem,2.4vw,1.3rem);opacity:0;pointer-events:none;text-shadow:0 0 18px #6ceaff}
#warp .wp-x{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));padding:9px 16px;border:1px solid #ffffff55;border-radius:999px;background:#ffffff14;backdrop-filter:blur(8px);font-size:.8rem;cursor:pointer}
#warp .wp-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}`;
  document.head.appendChild(css);
  let root, cv, c2, stage, endEl, flash, open = false, raf = 0, tl = null, stars = [], sp = { v: 4 }, snd = null, loaded = null, capsP = null, closing = false, endT = 0, last = 0;

  // Slot 1–5 memakai foto awal (foto1.jpg … foto5.jpg), atau memori/memoriN.jpg kalau ada. Slot 6–20: memori/memoriN.jpg.
  const probe = src => new Promise(res => { const im = new Image(); im.onload = () => res(src); im.onerror = () => res(null); im.src = src; });
  const load = () => Promise.all(Array.from({ length: MAX }, (_, k) => { const i = k + 1, c = ['memori/memori' + i + '.jpg']; if (i <= 5) c.push('foto' + i + '.jpg'); return c.reduce((p, src) => p.then(ok => ok || probe(src)), Promise.resolve(null)); }));
  function build() {
    root = document.createElement('div'); root.id = 'warp'; root.setAttribute('data-lenis-prevent', '');
    root.innerHTML = '<canvas></canvas><div class="wp-stage"></div><div class="wp-title">WARP OF TIME</div><div class="wp-end">✦ &nbsp; every moment, one journey &nbsp; ✦</div><div class="wp-x" role="button">✕ KEMBALI</div><div class="wp-flash"></div>';
    document.body.appendChild(root); cv = root.querySelector('canvas'); c2 = cv.getContext('2d'); stage = root.querySelector('.wp-stage'); endEl = root.querySelector('.wp-end'); flash = root.querySelector('.wp-flash');
    root.querySelector('.wp-x').addEventListener('click', close);
    root.addEventListener('pointerdown', e => { if (!e.target.closest('.wp-x') && tl) G.to(tl, { timeScale: .25, duration: .4 }); });   // tahan = slow motion
    ['pointerup', 'pointercancel'].forEach(t => root.addEventListener(t, () => { if (tl) G.to(tl, { timeScale: 1, duration: .4 }); }));
    addEventListener('keydown', e => { if (open && (e.key === 'Escape' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
    for (let i = 0; i < 240; i++) stars.push({ a: Math.random() * 6.283, r: .05 + Math.random() * 1.2, z: Math.random() });
  }
  function frame(t) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t;
    const w = cv.width = innerWidth >> 1, h = cv.height = innerHeight >> 1; // kanvas setengah resolusi (hemat baterai)
    c2.fillStyle = '#02040c'; c2.fillRect(0, 0, w, h); const f = Math.max(w, h) * .6;
    stars.forEach((s, i) => {
      const z0 = s.z; s.z -= dt * (.12 + .5 * sp.v); if (s.z <= .02) { s.z = 1; s.a = Math.random() * 6.283; s.r = .05 + Math.random() * 1.2; return; }
      if (s.z > 1.05) { s.z = .03; s.a = Math.random() * 6.283; s.r = .05 + Math.random() * 1.2; return; }
      const x0 = Math.cos(s.a) * s.r / z0 * f * .35, y0 = Math.sin(s.a) * s.r / z0 * f * .35, x1 = Math.cos(s.a) * s.r / s.z * f * .35, y1 = Math.sin(s.a) * s.r / s.z * f * .35;
      c2.strokeStyle = 'hsla(' + (190 + (i % 5) * 28) + ',90%,' + (60 + 30 * (1 - s.z)) + '%,' + Math.min(1, (1 - s.z) * 1.6) + ')'; c2.lineWidth = 1 + (1 - s.z) * 2;
      c2.beginPath(); c2.moveTo(w / 2 + x0, h / 2 + y0); c2.lineTo(w / 2 + x1, h / 2 + y1); c2.stroke();
    });
  }
  function whoosh() {
    try {
      const r = window.hofRoom, ac = r && !r.muted && r.ctx(); if (!ac) return; const t = ac.currentTime, D = 3, nb = ac.createBuffer(1, ac.sampleRate * D | 0, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); n.buffer = nb; bp.type = 'bandpass'; bp.Q.value = .7;
      bp.frequency.setValueAtTime(200, t); bp.frequency.exponentialRampToValueAtTime(4200, t + 1.6); bp.frequency.exponentialRampToValueAtTime(600, t + D);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + 1.2); g.gain.exponentialRampToValueAtTime(.0001, t + D);
      o.type = 'sine'; o.frequency.value = 55; og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.18, t + 2); og.gain.setTargetAtTime(.0001, t + 18, 3);
      n.connect(bp); bp.connect(g); g.connect(ac.destination); o.connect(og); og.connect(ac.destination); n.start(t); o.start(t); snd = { og, o, ac };
    } catch (e) {}
  }
  async function openW() {
    if (open) return; open = true; if (!root) build(); window.hofLocked = true;
    const caps = await (capsP || (capsP = fetch('memori/caption.txt', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').catch(() => '').then(t => { const o = {}; t.split(/\r?\n/).forEach(l => { const m = l.match(/^\s*(\d+)\s*[:=]\s*(.*)$/); if (m && m[2].trim()) o[+m[1]] = m[2].trim(); }); return o; }))), list = await (loaded || (loaded = load())), n = Math.max(MIN, Math.min(MAX, list.reduce((mx, sr, i) => sr ? i + 1 : mx, 0))); stage.innerHTML = '';
    const cards = [], R0 = Math.min(innerWidth, innerHeight * 1.7) * .27;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'wp-card';
      c.innerHTML = (list[i] ? '<img alt="" draggable="false" src="' + list[i] + '">' : '<div class="ph">✦</div>') + '<p></p>'; c.querySelector('p').textContent = caps[i + 1] || (list[i] && !list[i].startsWith('memori/') ? CAP[i + 1] : '') || 'MEMORI ' + (i + 1);   // caption: dari memori/caption.txt; bawaan (CAP) hanya untuk foto awal
      stage.appendChild(c); cards.push(c);
      if (i === 14) { c.classList.add('wp-hero'); G.set(c, { xPercent: -50, yPercent: -50, x: 0, y: 0, rotation: 0, z: -2600, opacity: 0 }); continue; }   // polaroid ke-15 tepat di tengah
      const a = i * 2.39996, r = R0 * (.8 + (i % 3) * .28); G.set(c, { xPercent: -50, yPercent: -50, x: Math.cos(a) * r * 1.25, y: Math.sin(a) * r * .7, rotation: (Math.random() - .5) * 14, z: -2600, opacity: 0 });
    }
    root.style.display = 'block'; sp.v = 5; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); whoosh();
    if (tl) tl.kill(); const STEP = 1.35, DUR = 7, HOLD = 3.6, EXTRA = HOLD + 2.2, HERO = 14, hh = cards[HERO].offsetHeight || 300, sc = Math.min(1.9, innerHeight * .8 / hh), zH = 700 - 700 / sc;
    tl = G.timeline({ onComplete: () => { G.to(endEl, { opacity: 1, duration: 1.4 }); endT = setTimeout(close, 4200); } });   // selesai: otomatis ketarik balik keluar
    tl.fromTo(flash, { opacity: 1 }, { opacity: 0, duration: 1.1, ease: 'power2.out' }, 0);
    G.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .5 }); G.to(sp, { v: 1, duration: 3 });
    cards.forEach((c, i) => {
      const t0 = 1.2 + i * STEP + (i > HERO ? EXTRA : 0);
      if (i === HERO) {   // polaroid ke-15: berhenti di tengah layar dan ditahan sebentar (untuk foto seseorang)
        tl.fromTo(c, { z: -2600 }, { z: zH, duration: 5.5, ease: 'power2.out' }, t0).to(c, { opacity: 1, duration: 1.2 }, t0).to(c, { z: zH + 60, duration: HOLD, ease: 'none' }, t0 + 5.5)
          .to(c, { z: 900, duration: 1.3, ease: 'power2.in' }, t0 + 5.5 + HOLD).to(c, { opacity: 0, duration: .6 }, t0 + 5.5 + HOLD + .7);
      } else tl.fromTo(c, { z: -2600 }, { z: 700, duration: DUR, ease: 'none' }, t0).to(c, { opacity: 1, duration: 1.2 }, t0).to(c, { opacity: 0, duration: .8 }, t0 + DUR - .8);
    });
    G.set(endEl, { opacity: 0 });
  }
  function close() {   // keluar = 'trackback': foto terbang mundur, bintang mengalir terbalik, layar memutih, lalu ketarik keluar dari portal
    if (!open || closing) return; closing = true; clearTimeout(endT); G.killTweensOf(endEl); G.to(endEl, { opacity: 0, duration: .3 });
    if (snd) { try { snd.og.gain.cancelScheduledValues(0); snd.og.gain.setTargetAtTime(.0001, snd.ac.currentTime, .2); snd.o.stop(snd.ac.currentTime + 1); } catch (e) {} snd = null; }
    const done = () => {
      if (tl) { tl.kill(); tl = null; }
      root.style.display = 'none'; cancelAnimationFrame(raf); stage.innerHTML = ''; open = false; closing = false; window.hofLocked = false;
      if (window.hofRoom && hofRoom.pullOut) hofRoom.pullOut();
      if (window.hofOnce && hofOnce.has('portal') && window.hofRoom && hofRoom.collapsePortal) hofRoom.collapsePortal();
    };
    G.to(sp, { v: -6, duration: 1.3, ease: 'power2.in' });
    if (tl) { tl.pause(); tl.timeScale(1); tl.tweenTo(0, { duration: 1.6, ease: 'power2.in', onComplete: done }); } else G.to(root, { opacity: 0, duration: .4, onComplete: done });
  }
  window.hofWarp = { open: openW, close };
})();
