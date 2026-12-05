// Kokpit: stik PS2 3D yang bisa diambil dan dipegang, mengendalikan laser blaster di luar pesawat untuk menembak 15 bintang acak.
// Semua kena = asteroid raksasa lewat. Kode ← → ↑ ↓ ← → ↑ ↓ (D-pad stik 3D / stik asli / keyboard) = "SOMETHING JUST HAPPENED" lalu lingkaran di lobi terbuka jadi portal Warp of Time.
(() => {
  const T = window.THREE, G = window.gsap, hall = document.getElementById('hallOfFame'), cvs = document.getElementById('roomCanvas');
  if (!T || !G || !hall || !cvs) return;
  const R = () => window.hofRoom, TOTAL = 15, CODE = ['L', 'R', 'U', 'D', 'L', 'R', 'U', 'D'], PADW = { x: 3, z: 31.4 };
  const css = document.createElement('style');
  css.textContent = `
#ckHud{position:absolute;inset:0;z-index:14;pointer-events:none;display:none;font-family:"Space Grotesk",system-ui,sans-serif;color:#eaf6ff}
#ckHud .ck-cross,#ckHud .ck-score,#ckHud .ck-fire{display:none}
#ckHud.armed .ck-cross,#ckHud.armed .ck-score{display:block}
#ckHud.armed .ck-fire{display:grid}
#ckHud .ck-cross{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border:2px solid #6ceaffcc;border-radius:50%;box-shadow:0 0 10px #6ceaff88;transition:transform .12s,border-color .12s}
#ckHud .ck-cross::before{content:"";position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:#6ceaff}
#ckHud .ck-cross.hot{border-color:#ff5d5d;box-shadow:0 0 14px #ff5d5d;transform:scale(1.18)}
#ckHud .ck-cross.hot::before{background:#ff5d5d}
#ckHud .ck-score{position:absolute;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);text-align:center;text-shadow:0 0 10px #000}
#ckHud .ck-score b{display:block;font-size:1.15rem;color:#ffe9a8}
#ckHud .ck-score small{font-size:.6rem;letter-spacing:.25em;opacity:.7}
#ckHud .ck-msg{position:absolute;top:26%;left:0;right:0;text-align:center;padding:0 20px;font-size:clamp(1rem,3vw,1.6rem);letter-spacing:.2em;text-shadow:0 0 18px #6ceaff;opacity:0}
#ckHud .ck-fire{position:absolute;right:max(26px,env(safe-area-inset-right));bottom:max(28px,env(safe-area-inset-bottom));width:78px;height:78px;border-radius:50%;place-items:center;font-size:2rem;background:#ff5d5d30;border:2px solid #ff8a8acc;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}
#ckHud .ck-fire:active{background:#ff5d5d88}
#ckHud .ck-score{pointer-events:auto}
#ckHud .ck-pw{position:absolute;inset:0;display:none;place-items:center;background:#000b;pointer-events:auto;z-index:20}
#ckHud .ck-pwbox{width:min(86vw,340px);padding:18px;border:1px solid #6ceaff66;border-radius:16px;background:#07101f;text-align:center;box-shadow:0 0 30px #6ceaff33}
#ckHud .ck-pwbox small{letter-spacing:.3em;font-size:.7rem;color:#9ff4ff}
#ckHud .ck-pwbox input{width:100%;box-sizing:border-box;margin:12px 0 8px;padding:12px 14px;border-radius:10px;border:1px solid #4a6a9a;background:#0d1730;color:#fff;font:inherit;text-align:center;letter-spacing:.15em}
#ckHud .ck-pwb{display:flex;gap:10px;justify-content:center}
#ckHud .ck-pwb span{padding:9px 20px;border-radius:999px;border:1px solid #ffffff44;cursor:pointer;font-size:.85rem}
#ckHud .ck-pwb .ok{background:#ffb15c;color:#1b0d00;font-weight:700;border:0}
#ckHud .ck-pwbox em{display:block;min-height:1.2em;margin-top:8px;font-size:.75rem;font-style:normal;color:#ff8a8a}
#ckHud .ck-clue{position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;display:none;text-shadow:0 0 16px #6ceaff}
#ckHud .ck-clue small{display:block;font-size:.7rem;letter-spacing:.3em;opacity:.8}
#ckHud .ck-clue b{display:block;margin:.35em 0;font-size:clamp(1.6rem,6vw,3rem);letter-spacing:.35em;color:#9ff4ff}
#ckHud .ck-warn{position:absolute;inset:0;display:none;opacity:0;place-items:center;align-content:center;text-align:center;background:radial-gradient(ellipse at 50% 50%,#ff000010,#d4000099 100%);animation:ckpulse .9s ease-in-out infinite}
@keyframes ckpulse{0%,100%{filter:brightness(.6)}50%{filter:brightness(1.4)}}
#ckHud .ck-warn .ck-tri{font-size:clamp(2rem,7vw,3.4rem);color:#ff3b3b;text-shadow:0 0 20px #f00}
#ckHud .ck-warn b{display:block;font-size:clamp(1.3rem,5vw,2.8rem);letter-spacing:.22em;color:#ff4b4b;text-shadow:0 0 22px #f00,2px 0 #00e5ff,-2px 0 #ff00aa}
#ckHud .ck-warn small{display:block;margin-top:.8em;font-size:clamp(.7rem,1.8vw,1rem);letter-spacing:.3em;color:#ffd0d0}`;
  document.head.appendChild(css);
  const hud = document.createElement('div'); hud.id = 'ckHud';
  hud.innerHTML = '<div class="ck-cross"></div><div class="ck-score"><b></b><small></small></div><div class="ck-msg"></div><div class="ck-fire" role="button" aria-label="Tembak">🔫</div>' +
    '<div class="ck-pw"><div class="ck-pwbox"><small>🔑 AKSES PEMILIK</small><input type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="passcode"><div class="ck-pwb"><span role="button" class="ok">BUKA</span><span role="button" class="no">BATAL</span></div><em></em></div></div><div class="ck-clue"><small>📡 TRANSMISI DITERIMA</small><b>◄ ► ▲ ▼</b><small>ULANGI SEKALI LAGI — GUNAKAN D-PAD STIK</small></div><div class="ck-warn"><div class="ck-tri">⚠</div><b>SOMETHING JUST HAPPENED</b><small>THE RING IN THE HALL HAS OPENED</small></div>';
  hall.appendChild(hud);
  const q = s => hud.querySelector(s), msgEl = q('.ck-msg'), crossEl = q('.ck-cross'), scoreEl = q('.ck-score b'), subEl = q('.ck-score small'), fireEl = q('.ck-fire'), warnEl = q('.ck-warn'), clueEl = q('.ck-clue');
  const padBtn = document.createElement('div'); padBtn.className = 'fp-open'; padBtn.setAttribute('role', 'button'); padBtn.style.bottom = 'max(124px,env(safe-area-inset-bottom))'; hall.appendChild(padBtn);
  // passcode pemilik: membuka portal Warp of Time tanpa batas sekali pakai (5x ketuk skor, tombol P, atau muncul saat portal sudah tertutup)
  const pw = q('.ck-pw'), pwIn = pw.querySelector('input'), pwEm = pw.querySelector('em'); let fails = 0, lockUntil = 0, taps = 0, tapT = 0;
  function openPw() { if (pw.style.display === 'grid') return; window.hofLocked = true; pw.style.display = 'grid'; pwIn.value = ''; pwEm.textContent = ''; setTimeout(() => pwIn.focus(), 60); }
  function closePw() { pw.style.display = 'none'; pwIn.blur(); window.hofLocked = false; }
  function submitPw() {
    if (performance.now() < lockUntil) { pwEm.textContent = 'Terlalu banyak percobaan, tunggu sebentar'; return; }
    if (window.hofOnce && hofOnce.checkOwner(pwIn.value)) { hofOnce.setOwner(); closePw(); fails = 0; msg('🔑 AKSES PEMILIK AKTIF — PORTAL TANPA BATAS', 3200); setTimeout(() => { if (!R().portalOpen) warn(); }, 900); }
    else { fails++; pwEm.textContent = 'Passcode salah'; pwIn.value = ''; if (fails >= 5) { lockUntil = performance.now() + 60000; fails = 0; } tone(300, 120, .3, 'sawtooth', .05); }
  }
  pw.querySelector('.ok').addEventListener('click', submitPw); pw.querySelector('.no').addEventListener('click', closePw);
  pwIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') submitPw(); else if (e.key === 'Escape') closePw(); });
  q('.ck-score').addEventListener('pointerdown', () => { const n = performance.now(); taps = n - tapT < 1200 ? taps + 1 : 1; tapT = n; if (taps >= 5) { taps = 0; openPw(); } });
  addEventListener('keydown', e => { if (active && !window.hofLocked && e.key.toLowerCase() === 'p') openPw(); });
  const v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3(), REF = new T.Vector3(0, 1.65, 27), tmp = new T.Object3D(), ray = new T.Raycaster(), ndc = new T.Vector2();
  let built = false, active = false, armed = false, starTex = null, round = null, cool = 0, hot = false, buf = [], bufT = 0, gpName = '', base = null, prevDir = null, side = 0, padSt = '', ly = 0, lp = 0;
  let turret, barrels, tips = [], flashes = [], worldPad, ring, held;
  const targets = [], hold = { pad: false, touch: false, key: false };

  function msg(t, ms) {
    msgEl.textContent = t; G.killTweensOf(msgEl);
    G.timeline().fromTo(msgEl, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: .35 }).to(msgEl, { opacity: 0, duration: .6 }, '+=' + ((ms || 2200) / 1000));
  }
  const ctx = () => { const r = R(); return r && !r.muted ? r.ctx() : null; };
  function tone(f0, f1, dur, type, vol) {
    const ac = ctx(); if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  }
  function rumble(sec, vol) {
    const ac = ctx(); if (!ac) return; const t = ac.currentTime, nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb; n.loop = true; lp.type = 'lowpass'; lp.frequency.value = 110;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + sec * .4); g.gain.exponentialRampToValueAtTime(.0001, t + sec);
    n.connect(lp); lp.connect(g); g.connect(ac.destination); n.start(t); n.stop(t + sec + .1);
  }
  function upd() { if (!round) return; scoreEl.textContent = '★ ' + round.hits + '/' + TOTAL; subEl.textContent = 'MUNCUL ' + round.spawned + '/' + TOTAL; }

  // ----- model stik PS2 (dipakai di konsol dan di tangan) -----
  function padModel(isHeld) {
    const g = new T.Group(), hits = [], P = {}; let ro = 1000;
    const m = (geo, col, x, y, z, ry) => { const k = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col })); k.position.set(x, y, z); if (ry) k.rotation.y = ry; if (isHeld) { k.material.depthTest = false; k.renderOrder = ro++; } g.add(k); return k; };
    const B = (w, h, d) => new T.BoxGeometry(w, h, d), C = (r, h) => new T.CylinderGeometry(r, r, h, 14);
    m(B(.2, .03, .12), 0x2a2d36, 0, 0, 0); m(B(.075, .034, .135), 0x2a2d36, -.118, -.002, .06, .25); m(B(.075, .034, .135), 0x2a2d36, .118, -.002, .06, -.25);
    m(B(.07, .022, .02), 0x1d2027, -.085, .005, -.07); m(B(.07, .022, .02), 0x1d2027, .085, .005, -.07);
    m(C(.004, .2), 0x15171c, 0, .0, -.16).rotation.x = Math.PI / 2;
    m(B(.05, .01, .016), 0x0f1116, -.075, .02, -.005); m(B(.016, .01, .05), 0x0f1116, -.075, .02, -.005);
    [[0x4cd08a, 0, -.027], [0x4a7bff, 0, .027], [0xe05fb0, -.027, 0], [0xff5a5a, .027, 0]].forEach((b, i) => { const k = m(C(.0105, .01), b[0], .075 + b[1], .02, -.005 + b[2]); if (i === 1) P.x = k; });
    P.thumbL = m(new T.CylinderGeometry(.017, .02, .018, 14), 0x15171c, -.035, .024, .042); P.thumbR = m(new T.CylinderGeometry(.017, .02, .018, 14), 0x15171c, .035, .024, .042);
    m(B(.014, .006, .008), 0x777f8d, -.012, .017, 0); m(B(.014, .006, .008), 0x777f8d, .012, .017, 0);
    const proxy = (w, x, z, act) => { const p = new T.Mesh(B(w, .04, w), new T.MeshBasicMaterial({ visible: false })); p.position.set(x, .03, z); p.userData.act = act; g.add(p); hits.push(p); };
    proxy(.05, -.109, -.005, 'L'); proxy(.05, -.041, -.005, 'R'); proxy(.05, -.075, -.039, 'U'); proxy(.05, -.075, .029, 'D'); proxy(.055, .075, .022, 'fire');
    return { g, hits, P };
  }

  function build() {
    built = true; const r = R(), cam = r.cam, scene = r.scene;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#ffe9a8aa'); gr.addColorStop(1, '#ffb15c00'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    x.fillStyle = '#fff6d8'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 17 : 44; x.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } x.closePath(); x.fill();
    starTex = new T.CanvasTexture(c);
    // laser blaster di luar pesawat (terlihat lewat jendela kokpit); membidik mengikuti crosshair
    const bm = (w, h, d, px, py, pz, col, par) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: col, fog: false })); k.position.set(px, py, pz); (par || turret).add(k); return k; };
    turret = new T.Group(); turret.position.set(0, 1.6, 36.3); scene.add(turret);
    const hull = new T.Mesh(new T.BoxGeometry(1.8, 1.4, 1.8), new T.MeshBasicMaterial({ color: 0x39424f, fog: false })); hull.position.set(0, .85, 36.3); scene.add(hull);
    bm(1.7, .7, 1.5, 0, 0, 0, 0x4a5566); bm(1.9, .12, 1.7, 0, .38, 0, 0x2a3140); bm(.5, .3, 1, 0, .5, -.2, 0x2a3140);
    barrels = new T.Group(); turret.add(barrels);
    [-.5, .5].forEach((bx, i) => {
      const b = new T.Mesh(new T.CylinderGeometry(.1, .12, 4.4, 14), new T.MeshBasicMaterial({ color: 0x7b8798, fog: false })); b.rotation.x = Math.PI / 2; b.position.set(bx, 0, 2.7); barrels.add(b);
      const t = new T.Mesh(new T.CylinderGeometry(.14, .14, .18, 14), new T.MeshBasicMaterial({ color: 0x6ceaff, fog: false })); t.rotation.x = Math.PI / 2; t.position.set(bx, 0, 4.95); barrels.add(t);
      bm(.06, .06, 3.2, bx, .13, 2.4, 0x6ceaff, barrels);
      const f = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: 0x8ff3ff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); f.position.set(bx, 0, 5.1); f.scale.setScalar(.01); turret.add(f);
      tips.push(new T.Vector3(bx, 0, 5.1)); flashes.push(f);
    });
    // stik di konsol (bisa diambil) dan versi di tangan (menempel di kamera)
    worldPad = padModel(false); worldPad.g.scale.setScalar(.9); worldPad.g.position.set(PADW.x, 1.13, PADW.z); worldPad.g.rotation.y = Math.PI; scene.add(worldPad.g);
    ring = new T.Mesh(new T.RingGeometry(.3, .36, 32), new T.MeshBasicMaterial({ color: 0xffb15c, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(PADW.x, 1.12, PADW.z); scene.add(ring);
    held = padModel(true); held.g.scale.setScalar(1.2); held.g.position.set(0, -.24, -.5); held.g.rotation.x = 1.1; held.g.visible = false; cam.add(held.g); scene.add(cam);
    if (window.hofFX) { hofFX.skipRefl = hofFX.skipRefl || []; hofFX.skipRefl.push(held.g); }
  }
  function clearTargets() { targets.splice(0).forEach(t => { t.alive = false; if (t.life) t.life.kill(); G.killTweensOf([t.sp.scale, t.sp.material]); R().scene.remove(t.sp); t.sp.material.dispose(); }); }

  function spawn() {
    const az = (Math.random() * 2 - 1) * .52, el = .05 + Math.random() * .15, d = 70 + Math.random() * 30;   // kiri-kanan ±30°, tinggi 3–11°: pasti terlihat lewat jendela
    const sp = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: 0xffe9b0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
    sp.position.set(REF.x + Math.sin(az) * Math.cos(el) * d, REF.y + Math.sin(el) * d, REF.z + Math.cos(az) * Math.cos(el) * d); sp.scale.setScalar(.01);
    R().scene.add(sp); const t = { sp, alive: true }; targets.push(t);
    G.to(sp.scale, { x: 7, y: 7, duration: .5, ease: 'back.out(2)' }); G.to(sp.material, { opacity: 1, duration: .4 }); G.to(sp.material, { rotation: Math.PI, duration: 6, ease: 'none' });
    t.life = G.delayedCall(6, () => kill(t, false));
  }
  function burst(p) {
    const scene = R().scene;
    for (let i = 0; i < 14; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: i % 2 ? 0xffe9b0 : 0x6ceaff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      s.position.copy(p); s.scale.setScalar(2.2); scene.add(s);
      const a = Math.random() * 6.283, b = Math.random() * 6.283, d = 6 + Math.random() * 9;
      G.to(s.position, { x: p.x + Math.cos(a) * Math.cos(b) * d, y: p.y + Math.sin(b) * d, z: p.z + Math.sin(a) * Math.cos(b) * d, duration: .8, ease: 'power2.out' });
      G.to(s.material, { opacity: 0, duration: .8, onComplete: () => { scene.remove(s); s.material.dispose(); } });
    }
  }
  function kill(t, hit) {
    if (!t.alive) return; t.alive = false; if (t.life) t.life.kill();
    const i = targets.indexOf(t); if (i >= 0) targets.splice(i, 1);
    if (hit) { burst(t.sp.position); tone(700, 1500, .25, 'sine', .12); R().kick(.35); }
    G.killTweensOf([t.sp.scale, t.sp.material]);
    G.to(t.sp.material, { opacity: 0, duration: hit ? .12 : .5, onComplete: () => { R().scene.remove(t.sp); t.sp.material.dispose(); } });
    if (!hit) G.to(t.sp.scale, { x: 1, y: 1, duration: .5 });
    if (!round) return; if (hit) round.hits++; round.resolved++; upd();
    if (round.resolved >= TOTAL && round.running) finish();
  }
  function startRound() { clearTargets(); round = { spawned: 0, hits: 0, resolved: 0, next: .9, running: true }; upd(); msg('TEMBAK 15 BINTANG ✦', 2600); }
  function finish() {
    round.running = false;
    if (round.hits >= TOTAL) { msg('PERFECT! 15/15 ★', 2400); setTimeout(() => armed && asteroid(), 2200); setTimeout(() => armed && startRound(), 26000); }
    else { msg('HIT ' + round.hits + '/' + TOTAL + ' — COBA LAGI', 2600); setTimeout(() => armed && startRound(), 3600); }
  }
  function asteroid() {
    const r = R(), scene = r.scene;
    if (!scene.userData.rockLight) { scene.add(new T.DirectionalLight(0xffe2b0, 1.5), new T.AmbientLight(0x3a4a66, .9)); scene.userData.rockLight = true; }   // cahaya hanya memengaruhi batu
    const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const n = Math.sin(v.x * 3.1 + 1.3) * Math.cos(v.y * 2.7) * .2 + Math.sin(v.y * 7.3 + v.z * 5.1) * .08 + Math.cos(v.z * 11.7 + v.x * 9.3) * .05; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x8c7b6b, flatShading: true })); m.scale.setScalar(34); m.position.set(-175, 26, 125); scene.add(m);
    msg('☄ ASTEROID RAKSASA MELEWATI KAPAL', 3200); rumble(16, .5);
    G.to(m.position, { x: 175, y: 20, z: 140, duration: 18, ease: 'none', onUpdate: () => r.kick(Math.max(0, 1 - Math.abs(m.position.x) / 110) * 1.3),
      onComplete: () => { scene.remove(m); g.dispose(); m.material.dispose(); msg('★ SEMUA BINTANG TERTEMBAK ★', 3000); setTimeout(clue, 3400); } });
    G.to(m.rotation, { y: 2.4, x: .8, duration: 18, ease: 'none' });
  }

  function aimTarget() {   // bintang terdekat tepat di garis bidik, atau null (mengisi v3 = posisi kamera, v4 = arah bidik)
    const cam = R().cam; cam.getWorldPosition(v3); cam.getWorldDirection(v4); let best = null, bt = 1e9;
    targets.forEach(t => { const w = t.sp.position, tx = w.x - v3.x, ty = w.y - v3.y, tz = w.z - v3.z, tt = tx * v4.x + ty * v4.y + tz * v4.z; if (tt < 0) return; if (tx * tx + ty * ty + tz * tz - tt * tt < 21 && tt < bt) { bt = tt; best = t; } });
    return best;
  }
  function fire() {
    if (cool > 0 || !armed) return; cool = .18; const best = aimTarget();
    const end = best ? best.sp.position.clone() : v3.clone().addScaledVector(v4, 160); side ^= 1; const from = turret.localToWorld(tips[side].clone());
    const bolt = new T.Mesh(new T.BoxGeometry(.2, .2, 9), new T.MeshBasicMaterial({ color: 0x8ff3ff, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    bolt.position.copy(from); bolt.lookAt(end); R().scene.add(bolt);
    G.to(bolt.position, { x: end.x, y: end.y, z: end.z, duration: Math.max(.08, from.distanceTo(end) / 320), ease: 'none', onComplete: () => { R().scene.remove(bolt); bolt.geometry.dispose(); bolt.material.dispose(); if (best) kill(best, true); } });
    G.fromTo(barrels.position, { z: -.35 }, { z: 0, duration: .22, ease: 'power2.out' }); G.fromTo(flashes[side].scale, { x: 3, y: 3 }, { x: .01, y: .01, duration: .22 });
    G.fromTo(held.P.x.scale, { y: .3 }, { y: 1, duration: .15 }); tone(1100, 220, .14, 'square', .06); R().kick(.25);
  }

  // ----- kode rahasia: ← → ↑ ↓ ← → ↑ ↓ -----
  function warn() {
    warnEl.style.display = 'grid'; G.killTweensOf(warnEl);
    G.timeline().fromTo(warnEl, { opacity: 0 }, { opacity: 1, duration: .25 }).to(warnEl, { opacity: 0, duration: .8 }, '+=4.6').add(() => { warnEl.style.display = 'none'; });
    for (let i = 0; i < 8; i++) setTimeout(() => tone(i % 2 ? 950 : 640, i % 2 ? 640 : 950, .42, 'sawtooth', .045), i * 480);
    rumble(6, .45); R().kick(2.2); setTimeout(() => R().openPortal && R().openPortal(), 1500);
  }
  function clue() {   // petunjuk kode muncul setelah asteroid lewat (hanya kalau portal belum pernah dipakai di HP ini)
    if (!active || (window.hofOnce && hofOnce.has('portal'))) return;
    clueEl.style.display = 'block'; G.killTweensOf(clueEl);
    G.timeline().fromTo(clueEl, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .9 }).to(clueEl, { opacity: 0, duration: 1 }, '+=11').add(() => { clueEl.style.display = 'none'; });
    tone(900, 1300, .35, 'sine', .05);
  }
  function feed(d) {
    const now = performance.now(); if (now - bufT > 2300) buf = []; bufT = now; buf.push(d);
    if (buf[buf.length - 1] !== CODE[buf.length - 1]) buf = d === CODE[0] ? [d] : [];
    if (buf.length === CODE.length) {
      buf = []; if (R().portalOpen) return;
      if (window.hofOnce && hofOnce.has('portal')) { msg('🌀 PORTAL SUDAH TERTUTUP — HANYA BISA DIBUKA SEKALI', 3400); tone(320, 110, .6, 'sawtooth', .05); setTimeout(openPw, 1500); return; }
      warn();
    }
  }
  function press(a) {
    if (a === 'fire') { fire(); return; }
    feed(a); tone(500, 420, .06, 'square', .04);
    G.fromTo(held.g.rotation, { z: a === 'L' ? .07 : a === 'R' ? -.07 : 0, x: 1.1 + (a === 'U' ? -.06 : a === 'D' ? .06 : 0) }, { z: 0, x: 1.1, duration: .2 });
  }
  function dpad(gp) {
    const b = gp.buttons, ax = gp.axes, on = i => b[i] && b[i].pressed;
    if (on(12)) return 'U'; if (on(13)) return 'D'; if (on(14)) return 'L'; if (on(15)) return 'R';
    if (base && gp.mapping !== 'standard') {
      if (ax.length >= 8 && Math.abs(base[6]) < .1 && Math.abs(base[7]) < .1) { if (ax[6] < -.5) return 'L'; if (ax[6] > .5) return 'R'; if (ax[7] < -.5) return 'U'; if (ax[7] > .5) return 'D'; }
      const h = ax[9]; if (h !== undefined && base[9] > 1.1 && h < 1.1) { const k = (h + 1) * 3.5, i = Math.round(k); if (Math.abs(k - i) < .15) return ['U', null, 'R', null, 'D', null, 'L', null][i] || null; }   // D-pad sebagai hat (8 arah)
    }
    const x = ax[0] || 0, y = ax[1] || 0;   // mode digital: D-pad terbaca sebagai stik kiri
    if (Math.abs(x) > .9 && Math.abs(x) > Math.abs(y)) return x < 0 ? 'L' : 'R'; if (Math.abs(y) > .9) return y < 0 ? 'U' : 'D';
    return null;
  }
  function pollPad(dt) {
    const r = R(), pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
    for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    if (!gp) { r.ext.x = r.ext.y = 0; hold.pad = false; gpName = ''; base = null; prevDir = null; return; }
    if (gp.id !== gpName) { gpName = gp.id; base = gp.axes.slice(); msg('🎮 STIK ASLI TERDETEKSI', 2000); }
    const dz = v => Math.abs(v) < .2 ? 0 : v, std = gp.mapping === 'standard', ax = gp.axes;
    r.ext.x = dz(ax[0] || 0); r.ext.y = dz(ax[1] || 0);
    const rx = dz(ax[2] || 0), ry = dz(ax[std || ax.length < 6 ? 3 : 5] || 0); if (rx || ry) r.look(-rx * 2.2 * dt, -ry * 1.6 * dt);
    hold.pad = gp.buttons.slice(0, 8).some(b => b && b.pressed);
    const d = dpad(gp); if (d && d !== prevDir && active) feed(d); prevDir = d;
  }

  // ----- ambil / taruh stik -----
  const nearPad = () => Math.hypot(R().pos.x - PADW.x, R().pos.z - PADW.z) < 3;
  function equip() {
    if (armed || !active || !nearPad()) return; armed = true; worldPad.g.visible = ring.visible = false; held.g.visible = true; hud.classList.add('armed');
    G.fromTo(held.g.position, { y: -.8 }, { y: -.24, duration: .8, ease: 'power3.out' }); tone(300, 700, .2, 'triangle', .08);
    setTimeout(() => armed && !round && startRound(), 900); msg('STIK DIAMBIL — ARAHKAN BLASTER KE BINTANG', 2800);
  }
  function unequip(instant) {
    if (!armed) return; armed = false; clearTargets(); round = null; hold.touch = hold.key = false; hud.classList.remove('armed'); worldPad.g.visible = ring.visible = true;
    if (instant) held.g.visible = false; else G.to(held.g.position, { y: -.8, duration: .5, ease: 'power2.in', onComplete: () => { if (!armed) held.g.visible = false; } });
  }
  const togglePad = () => armed ? unequip() : equip();
  padBtn.addEventListener('click', togglePad);
  addEventListener('keydown', e => {
    if (!active || window.hofLocked) return; const k = e.key.toLowerCase();
    if (k === 'e') togglePad();
    if (armed && (e.key === ' ' || k === 'f')) { hold.key = true; e.preventDefault(); }
    const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key]; if (m && !e.repeat) feed(m);
  });
  addEventListener('keyup', e => { if (e.key === ' ' || e.key.toLowerCase() === 'f') hold.key = false; });
  fireEl.addEventListener('pointerdown', e => { hold.touch = true; e.preventDefault(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => fireEl.addEventListener(t, () => { hold.touch = false; }));
  addEventListener('pointerdown', e => {   // sentuh D-pad / tombol ✕ pada stik 3D di tangan
    if (!armed || window.hofLocked || e.target !== cvs) return;
    const b = cvs.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(ndc, R().cam); const h = ray.intersectObjects(held.hits, false)[0];
    if (h) { e.stopImmediatePropagation(); e.preventDefault(); press(h.object.userData.act); }
  }, true);

  function setActive(on) {
    active = on; if (on && !built) build();
    hud.style.display = on ? 'block' : 'none';
    if (on) { buf = []; setTimeout(() => active && !armed && msg('🎮 AMBIL STIK DI KONSOL', 3200), 900); } else unequip(true);
  }
  new MutationObserver(() => { if (active && !hall.classList.contains('hof-visible')) setActive(false); }).observe(hall, { attributes: true, attributeFilter: ['class'] });

  window.hofTick = (dt, s) => {
    const r = R(); if (!r || !r.scene || !r.cam) return;
    pollPad(dt);
    const on = r.pos.z > 10.8 && Math.abs(r.pos.x) < 10.2;
    if (on !== active) setActive(on);
    if (!active) return;
    cool -= dt;
    if (round && round.running) { round.next -= dt; if (round.spawned < TOTAL && round.next <= 0) { spawn(); round.spawned++; round.next = 1 + Math.random() * 1.6; upd(); } }
    const tg = aimTarget(), h = armed && !!tg; if (h !== hot) { hot = h; crossEl.classList.toggle('hot', h); }
    // blaster di luar pesawat mengikuti bidikan
    tmp.position.copy(turret.position); tmp.lookAt(armed && v4.z > .15 ? v5.copy(v3).addScaledVector(v4, 120) : v5.set(0, 1.7, 80)); turret.quaternion.slerp(tmp.quaternion, Math.min(1, dt * 8));
    ring.material.opacity = .35 + .25 * Math.sin(s * 3);
    if (armed) {   // stik di tangan: bergoyang pelan, stik analog kanan mengikuti gerak bidikan
      const cam = r.cam, dy = cam.rotation.y - ly, dp = cam.rotation.x - lp; ly = cam.rotation.y; lp = cam.rotation.x;
      held.P.thumbR.rotation.z = Math.max(-.4, Math.min(.4, dy * 12)); held.P.thumbR.rotation.x = Math.max(-.4, Math.min(.4, -dp * 12)); held.g.position.x = Math.sin(s * 1.3) * .004;
      if (!window.hofLocked && (hold.pad || hold.touch || hold.key)) fire();
    }
    const st = active ? (armed ? 'T' : nearPad() ? 'A' : '') : ''; if (st !== padSt) { padSt = st; padBtn.style.display = st ? 'block' : 'none'; padBtn.textContent = armed ? '↩ TARUH STIK' : '🎮 AMBIL STIK'; }
  };
})();
