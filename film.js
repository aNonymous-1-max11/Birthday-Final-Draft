// Pemilih film (landscape): carousel kaca dengan GSAP. Muncul saat pemain mendekati proyektor dan belum ada film yang diputar.
// Geser: panah kiri/kanan, swipe, atau tombol ‹ ›. Enter / tap kartu tengah = putar. Saat film main, carousel hilang.
(() => {
  const hall = document.getElementById('hallOfFame'), data = window.hofData, G = window.gsap;
  if (!hall || !data || !data.movies || !G) return;
  const M = data.movies, N = M.length, H = N >> 1;
  const css = document.createElement('style');
  css.textContent = `
#filmPick{position:absolute;inset:0;z-index:20;display:none;opacity:0;--ch:min(64vh,360px,78vw);--cw:calc(var(--ch)*.72);color:#eaf6ff;font-family:"Space Grotesk",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
@supports (height:1dvh){#filmPick{--ch:min(64dvh,360px,78vw)}}
#filmPick .fp-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,#2a1a0acc,#02040af2 74%);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#filmPick .fp-head{position:absolute;top:max(12px,env(safe-area-inset-top));left:max(18px,env(safe-area-inset-left));pointer-events:none}
#filmPick .fp-head small{display:block;letter-spacing:.3em;font-size:.62rem;color:#ffb15c}
#filmPick .fp-head h2{margin:.15em 0 0;font-size:1.1rem;font-weight:600}
#filmPick .fp-head p{margin:.3em 0 0;font-size:.62rem;opacity:.55}
#filmPick .fp-stage{position:absolute;left:0;right:0;top:47%;height:var(--ch);margin-top:calc(var(--ch)*-.5);perspective:1100px;touch-action:none}
#filmPick .fp-card{position:absolute;left:50%;top:50%;width:var(--cw);height:var(--ch);border-radius:18px;overflow:hidden;border:1px solid #ffffff30;background:#0b1424;box-shadow:0 22px 44px #000b,inset 0 0 0 1px #ffffff14;cursor:pointer;will-change:transform,opacity;backface-visibility:hidden}
#filmPick .fp-card img,#filmPick .fp-fb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-user-drag:none}
#filmPick .fp-fb{display:grid;place-items:center;font-size:2.4rem;background:linear-gradient(160deg,#3a2410,#0b1424 70%)}
#filmPick .fp-card::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(135deg,#ffffff2e,transparent 38%)}
#filmPick .fp-meta{position:absolute;left:0;right:0;bottom:0;padding:36px 10px 10px;background:linear-gradient(transparent,#050912f0 62%)}
#filmPick .fp-meta strong{display:block;font-size:.82rem;line-height:1.2}
#filmPick .fp-meta small{display:block;margin-top:2px;font-size:.6rem;opacity:.7}
#filmPick .fp-now{display:none;position:absolute;top:9px;left:9px;padding:3px 8px;border-radius:999px;background:#ffb15ccc;color:#1b0d00;font-size:.58rem;font-weight:700;letter-spacing:.08em}
#filmPick .fp-dim{position:absolute;inset:0;background:#02040a;opacity:0;pointer-events:none}
#filmPick .fp-nav,#filmPick .fp-x{display:grid;place-items:center;cursor:pointer;border:1px solid #ffffff40;background:#ffffff14;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
#filmPick .fp-nav{position:absolute;top:47%;margin-top:-24px;width:48px;height:48px;border-radius:50%;font-size:28px;line-height:1;padding-bottom:4px;z-index:30}
#filmPick .fp-nav.l{left:max(14px,env(safe-area-inset-left))}
#filmPick .fp-nav.r{right:max(14px,env(safe-area-inset-right))}
#filmPick .fp-play{position:absolute;left:50%;transform:translateX(-50%);bottom:max(14px,env(safe-area-inset-bottom));padding:11px 28px;border-radius:999px;background:linear-gradient(135deg,#ffb15c,#ff8a3d);color:#1b0d00;font-weight:600;font-size:.92rem;box-shadow:0 0 22px #ff9a4455;cursor:pointer;z-index:30;white-space:nowrap}
#filmPick .fp-x{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));width:38px;height:38px;border-radius:50%;font-size:.85rem;z-index:30}
.fp-open{display:none;position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));z-index:15;width:auto;margin:0;padding:10px 16px;border:1px solid #ffb15c99;border-radius:999px;background:#1b1206d9;color:#ffe7cc;font-size:.85rem;cursor:pointer;backdrop-filter:blur(8px)}`;
  document.head.appendChild(css);

  let root, btn, count, built = false, open = false, inRoom = false, active = 0, lastGo = 0, swiped = false;
  const cards = [], offs = [];
  const playing = () => window.hofRoom && window.hofRoom.movie >= 0;
  const rel = i => ((i - active + N + H) % N) - H;
  const L = o => { const a = Math.abs(o); return { x: o * cards[0].offsetWidth * .72, z: -a * 120, rotationY: -o * 32, scale: 1 - a * .1, opacity: a > 2.4 ? 0 : 1 - a * .28, zIndex: Math.round(20 - a * 5) }; };

  function showInfo() {
    const cur = window.hofRoom ? window.hofRoom.movie : -1;
    count.textContent = (active + 1) + ' / ' + N + ' · ' + M[active].title;
    cards.forEach((c, i) => c._now.style.display = i === cur ? 'block' : 'none');
  }
  function layout(instant) {
    cards.forEach((c, i) => {
      const o = rel(i), p = L(o), dim = Math.min(.6, Math.abs(o) * .3);
      G.killTweensOf(c);
      if (instant) { G.set(c, { xPercent: -50, yPercent: -50, y: 0, ...p }); G.set(c._dim, { opacity: dim }); }
      else if (Math.abs(o - offs[i]) > H) { // kartu paling ujung: keluar di satu sisi, masuk lagi dari sisi seberang
        G.timeline().to(c, { ...L(offs[i] < 0 ? -3 : 3), opacity: 0, duration: .25, ease: 'power2.in' })
          .set(c, { ...L(o < 0 ? -3 : 3), opacity: 0 }).to(c, { ...p, duration: .7, ease: 'power3.out' });
        G.to(c._dim, { opacity: dim, duration: .6, overwrite: true });
      } else { G.to(c, { ...p, duration: .8, ease: 'power3.out' }); G.to(c._dim, { opacity: dim, duration: .6, overwrite: true }); }
      offs[i] = o;
    });
    showInfo();
  }
  function go(d) {
    const t = performance.now(); if (!open || t - lastGo < 140) return; lastGo = t;
    active = (active + d + N) % N; layout(false);
  }
  function choose() {
    if (window.hofRoom && window.hofRoom.playMovie) window.hofRoom.playMovie(active);
    closePick();
  }
  function showPill() {
    if (!built || open || !inRoom) return;
    const pl = playing();
    btn.textContent = pl ? '⏏ GANTI FILM' : '🎞 PILIH FILM'; btn.style.display = 'block';
    G.fromTo(btn, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, delay: pl ? 2.5 : .2, ease: 'power2.out', overwrite: true });
  }
  function openPick() {
    if (open) return; build(); open = true; window.hofLocked = true;
    G.killTweensOf(btn); btn.style.display = 'none'; root.style.display = 'block';
    const cur = window.hofRoom ? window.hofRoom.movie : -1; if (cur >= 0) active = cur;
    layout(true);
    G.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .45, ease: 'power2.out', overwrite: true });
    G.from(cards, { y: 90, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08 });
  }
  function closePick() {
    if (!open) return; open = false;
    G.to(cards, { y: 40, opacity: 0, duration: .3, stagger: .03, ease: 'power2.in', overwrite: true });
    G.to(root, { opacity: 0, duration: .35, delay: .1, overwrite: true, onComplete: () => {
      if (open) return; root.style.display = 'none'; window.hofLocked = false; showPill();
    } });
  }
  function build() {
    if (built) return; built = true;
    root = document.createElement('div'); root.id = 'filmPick';
    root.innerHTML = '<div class="fp-bg"></div><div class="fp-head"><small>MOVIE ARCHIVE</small><h2>Pilih film</h2><p><span class="fp-count"></span><br>← → geser · Enter putar</p></div><div class="fp-stage"></div>' +
      '<div class="fp-nav l" role="button" aria-label="Sebelumnya">‹</div><div class="fp-nav r" role="button" aria-label="Berikutnya">›</div><div class="fp-play" role="button">▶ Putar</div><div class="fp-x" role="button" aria-label="Tutup">✕</div>';
    const st = root.querySelector('.fp-stage'); count = root.querySelector('.fp-count');
    M.forEach((m, i) => {
      const c = document.createElement('div'); c.className = 'fp-card'; c.setAttribute('role', 'button');
      c.innerHTML = '<div class="fp-fb">🎬</div><img alt="" draggable="false"><div class="fp-meta"><strong></strong><small></small></div><div class="fp-now">▶ DIPUTAR</div><div class="fp-dim"></div>';
      const im = c.querySelector('img'); im.onerror = () => im.remove(); im.src = m.img;
      c.querySelector('strong').textContent = m.title; c.querySelector('small').textContent = m.subtitle;
      c._dim = c.querySelector('.fp-dim'); c._now = c.querySelector('.fp-now');
      c.addEventListener('click', () => { if (swiped) return; if (i === active) choose(); else go(rel(i) > 0 ? 1 : -1); });
      st.appendChild(c); cards.push(c);
    });
    root.querySelector('.fp-nav.l').addEventListener('click', () => go(-1));
    root.querySelector('.fp-nav.r').addEventListener('click', () => go(1));
    root.querySelector('.fp-play').addEventListener('click', choose);
    root.querySelector('.fp-x').addEventListener('click', closePick);
    let sx = null;
    st.addEventListener('pointerdown', e => { sx = e.clientX; swiped = false; });
    addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) { swiped = true; go(dx < 0 ? 1 : -1); } });
    btn = document.createElement('div'); btn.className = 'fp-open'; btn.setAttribute('role', 'button');
    btn.addEventListener('click', () => { if (playing() && window.hofRoom.stopMovie) window.hofRoom.stopMovie(); openPick(); });
    hall.appendChild(root); hall.appendChild(btn);
  }
  addEventListener('keydown', e => {
    if (!open) return;
    const k = e.key;
    if (k === 'ArrowLeft') go(-1); else if (k === 'ArrowRight') go(1); else if (k === 'Enter' || k === ' ') choose(); else if (k === 'Escape') closePick(); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  addEventListener('resize', () => { if (open) layout(true); });

  // Dipanggil room.js saat pemain mendekati / menjauhi proyektor
  window.hofFilm = { pick() { build(); openPick(); }, enter(v) {
    inRoom = v;
    if (v) { build(); return playing() ? showPill() : openPick(); }
    if (!built) return;
    G.killTweensOf([root, btn, ...cards]); open = false; root.style.display = 'none'; btn.style.display = 'none'; window.hofLocked = false;
  } };
})();
