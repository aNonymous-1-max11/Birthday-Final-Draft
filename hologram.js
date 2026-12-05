// Hologram 3D: foto lagu/game melayang di atas panggung cahaya. Ganti pakai panah kiri/kanan.
(() => {
  const hall = document.getElementById('hallOfFame'), data = window.hofData, T = window.THREE;
  if (!hall || !data) return;
  const rooms = { hofMusic: 'music', hofGames: 'games' }, idx = { music: 0, games: 0 };
  let useGL = !!T, room = null, renderer, scene, cam, grp, plane, mat, parts, spd, posts, slot, fb, glitch = 0, token = 0, raf = 0, last = 0;
  const rings = [], loader = T && new T.TextureLoader();

  function gradTex(radial) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = radial ? x.createRadialGradient(64, 64, 0, 64, 64, 64) : x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(120,235,255,.95)'); g.addColorStop(1, 'rgba(40,140,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  const glow = (color, map, opacity = 1) => new T.MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });

  function build() {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(38, 1, .1, 50);
    cam.position.set(0, 3.2, 9.6); cam.lookAt(0, 1.8, 0);

    const disc = new T.Mesh(new T.CircleGeometry(3, 64), glow(0xffffff, gradTex(true), .5));
    disc.rotation.x = -Math.PI / 2; disc.position.y = .01; scene.add(disc);
    [[1.2, 2], [1.8, 1.4], [2.4, 2]].forEach((v, i) => {
      const r = new T.Mesh(new T.RingGeometry(v[0] - .04, v[0], 72, 1, 0, Math.PI * v[1]), glow(i === 1 ? 0xa99aff : 0x6ceaff, null, .6));
      r.rotation.x = -Math.PI / 2; r.position.y = .02; rings.push(r); scene.add(r);
    });
    const pp = [];
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * Math.PI * 2, h = .12 + Math.random() * .4;
      pp.push(Math.cos(a) * 2.8, 0, Math.sin(a) * 2.8, Math.cos(a) * 2.8, h, Math.sin(a) * 2.8);
    }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
    posts = new T.LineSegments(pg, new T.LineBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: .5, blending: T.AdditiveBlending }));
    scene.add(posts);
    const beam = new T.Mesh(new T.CylinderGeometry(.75, 1.3, 3.4, 40, 1, true), glow(0xffffff, gradTex(false), .3));
    beam.position.y = 1.7; scene.add(beam);

    const N = 140, pos = new Float32Array(N * 3); spd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 1.2;
      pos.set([Math.cos(a) * r, Math.random() * 3.6, Math.sin(a) * r], i * 3); spd[i] = .25 + Math.random() * .6;
    }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(pos, 3));
    parts = new T.Points(gg, new T.PointsMaterial({ color: 0x9ff3ff, size: .05, opacity: .55, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    scene.add(parts);

    mat = new T.ShaderMaterial({
      uniforms: { map: { value: null }, time: { value: 0 }, glitch: { value: 0 } },
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float time; uniform float glitch; varying vec2 vUv;
        void main(){
          vec2 uv = vUv;
          float g = glitch * step(.5, fract(sin(floor(uv.y*28.) + floor(time*18.)) * 43758.5453));
          uv.x += g * .06 * sin(time*40.);
          vec3 c = texture2D(map, uv).rgb;
          float l = dot(c, vec3(.299,.587,.114));
          vec3 holo = mix(c * 1.2, vec3(.55,.95,1.) * (.3 + l), .1);
          float scan = .9 + .1 * sin(vUv.y*260. + time*4.);
          float sweep = smoothstep(0., .06, .06 - abs(fract(time*.25) - vUv.y)) * .2;
          float edge = smoothstep(0.,.06,vUv.x) * smoothstep(1.,.94,vUv.x) * smoothstep(0.,.05,vUv.y) * smoothstep(1.,.95,vUv.y);
          float flick = .9 + .1 * sin(time*37.) * sin(time*11.);
          gl_FragColor = vec4((holo*scan + sweep + vec3(0.,.1,.14)*glitch) * flick, .95 * edge * (1. - glitch*.4));
        }`
    });
    plane = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
    plane.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1, 1)), new T.LineBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: .35 })));
    grp = new T.Group(); grp.add(plane); grp.position.y = 2.15; scene.add(grp);
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const s = t / 1000, dt = Math.min(.05, (t - last) / 1000); last = t;
    grp.rotation.y = s * .7; grp.position.y = 2.15 + Math.sin(s * 1.4) * .07;
    rings.forEach((r, i) => r.rotation.z = s * (i % 2 ? -.5 : .35));
    posts.rotation.y = s * .15;
    const p = parts.geometry.attributes.position;
    for (let i = 0; i < spd.length; i++) { let y = p.array[i * 3 + 1] + spd[i] * dt; p.array[i * 3 + 1] = y > 3.6 ? 0 : y; }
    p.needsUpdate = true;
    glitch *= .92; mat.uniforms.time.value = s; mat.uniforms.glitch.value = glitch;
    renderer.render(scene, cam);
  }

  function resize() {
    if (!useGL || !renderer || !slot) return;
    const r = slot.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  function applyTex(tex, asp) {
    tex.minFilter = T.LinearFilter; mat.uniforms.map.value = tex;
    const w = Math.min(2.2, 2.5 * asp); plane.scale.set(w, w / asp, 1); glitch = 1;
  }
  function iconTex(item) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 320;
    const x = c.getContext('2d'); x.fillStyle = '#0a1d35'; x.fillRect(0, 0, 256, 320);
    x.fillStyle = '#9ff3ff'; x.textAlign = 'center'; x.font = '110px sans-serif'; x.fillText(item.icon, 128, 170);
    x.font = '22px sans-serif'; x.fillText(item.title, 128, 250);
    return new T.CanvasTexture(c);
  }

  // ----- Suara: lagu yang sedang tampil diputar otomatis (musik/musik1.mp3 ... musik9.mp3) -----
  const audio = new Audio(); audio.loop = true; window.hofAudio = audio;
  let muted = false, blocked = false, fadeT = 0, atok = 0;
  const sbtn = Object.assign(document.createElement('button'), { type: 'button', className: 'holo-sound' });
  document.getElementById('hofMusic').appendChild(sbtn);
  function sLabel() { sbtn.textContent = blocked ? '▶ Putar suara' : muted ? '🔇 Suara mati' : '🔊 Suara nyala'; }
  function fade(to, ms, done) {
    clearInterval(fadeT); const from = audio.volume, st = Date.now();
    fadeT = setInterval(() => {
      const k = Math.min(1, (Date.now() - st) / ms); audio.volume = from + (to - from) * k;
      if (k === 1) { clearInterval(fadeT); if (done) done(); }
    }, 40);
  }
  function playTrack(i) {
    const my = ++atok;
    fade(0, 200, () => {
      if (my !== atok) return;
      audio.pause(); audio.src = 'musik/musik' + (i + 1) + '.mp3'; audio.currentTime = 0;
      const p = audio.play();
      if (p) p.then(() => { if (my !== atok) return; blocked = false; sLabel(); fade(.9, 900); })
        .catch(e => { blocked = !!e && e.name === 'NotAllowedError'; sLabel(); });
    });
  }
  function stopTrack() { atok++; fade(0, 350, () => audio.pause()); }
  sbtn.addEventListener('click', () => {
    if (blocked) { blocked = false; playTrack(idx.music); } else { muted = !muted; audio.muted = muted; }
    sLabel();
  });
  // Kalau browser memblokir autoplay, sentuhan berikutnya langsung memutar lagunya
  hall.addEventListener('pointerdown', e => {
    if (blocked && room === 'music' && !sbtn.contains(e.target)) { blocked = false; playTrack(idx.music); sLabel(); }
  }, true);
  sLabel();

  function show() {
    const item = data[room][idx[room]], n = data[room].length, scr = slot.closest('.hof-screen'), q = s => scr.querySelector(s);
    q('.holo-title').textContent = item.title;
    q('.holo-sub').textContent = room === 'music' ? item.artist : item.subtitle;
    q('.holo-count').textContent = (idx[room] + 1) + ' / ' + n;
    const act = q('.holo-actions'); act.replaceChildren();
    if (room === 'music') {
      const a = document.createElement('a'); a.className = 'hof-action'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(item.query); a.textContent = 'Find audio on YouTube'; act.appendChild(a);
    } else { const s = document.createElement('span'); s.className = 'note'; s.textContent = item.note; act.appendChild(s); }
    if (room === 'music') playTrack(idx.music);
    if (!useGL) { fb.src = item.img; return; }
    const my = ++token;
    loader.load(item.img, tex => { if (my === token) applyTex(tex, tex.image.width / tex.image.height); },
      undefined, () => { if (my === token) applyTex(iconTex(item), .8); });
    glitch = 1;
  }

  function mount(scr) {
    slot = scr.querySelector('.holo-slot');
    if (useGL && !renderer) { try { build(); } catch (e) { useGL = false; } }
    if (useGL) {
      slot.appendChild(renderer.domElement); resize(); setTimeout(resize, 700);
      if (!raf) raf = requestAnimationFrame(loop);
    } else {
      fb = fb || Object.assign(document.createElement('img'), { className: 'holo-fallback', alt: '' });
      slot.appendChild(fb);
    }
  }

  function sync() {
    const act = hall.querySelector('.hof-screen.active');
    const r = (hall.classList.contains('hof-visible') && act && rooms[act.id]) || null;
    if (r === room) return;
    room = r;
    if (room !== 'music') stopTrack();
    if (!room) { cancelAnimationFrame(raf); raf = 0; return; }
    mount(act); show();
  }
  new MutationObserver(sync).observe(hall, { subtree: true, attributes: true, attributeFilter: ['class'] });

  function go(d) { if (!room) return; const n = data[room].length; idx[room] = (idx[room] + d + n) % n; show(); }
  hall.querySelectorAll('.holo-arrow').forEach(b => b.addEventListener('click', () => go(+b.dataset.dir)));
  document.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); });
})();
