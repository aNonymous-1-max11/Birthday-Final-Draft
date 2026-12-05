// Kapal luar angkasa 3D yang bisa dijelajahi (first-person): lobi di tengah, ruang Musik, Game, Film, dan Kokpit.
// Dekati hologram untuk menyalakannya. Lagu otomatis terputar di ruang Musik.
(() => {
  const hall = document.getElementById('hallOfFame'), data = window.hofData, T = window.THREE, canvas = document.getElementById('roomCanvas');
  if (!hall || !data || !T || !canvas) return;
  const $ = id => document.getElementById(id);
  const items = [], doors = [], blocks = [], keys = {}, joy = { x: 0, y: 0 }, ext = { x: 0, y: 0 }, pos = { x: 0, z: 7 };
  const rects = [{ x0: -9.6, x1: 9.6, z0: -9.6, z1: 9.6 }, { x0: -39.6, x1: -10.4, z0: -7.6, z1: 7.6 }, { x0: 10.4, x1: 39.6, z0: -7.6, z1: 7.6 },
                 { x0: -7.6, x1: 7.6, z0: -39.6, z1: -10.4 }, { x0: -9.6, x1: 9.6, z0: 10.4, z1: 33.6 }];
  const walk = (x, z) => rects.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && (!r.door || r.door.open > .6)) && !blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
  const WALL = 0xe3e9f0, TRIM = 0xaab4c2, BAY = 0x0b1428, DK = 0x3a4452, DK2 = 0x252d3a, GR = 0x8d98a6, LED = [0xff5d5d, 0x5dffa0, 0xffc233, 0x6ceaff];
  let renderer, scene, cam, stars, globe, globe2, titleG, rctx, radarTex, loader, gradR, gradL;
  let built = false, running = false, raf = 0, last = 0, yaw = 0, pitch = 0, near = null, moved = false;
  let cine = null, vtex = null, curMovie = -1, vtok = 0, inFilm = false;
  const floors = []; let leanZ = 0, dust = null;
  let lampsOn = true, dkA = 0, dk = null, sring = null, seated = false, seatReady = false, seatPitch = 0, fovT = 68, lightBtn = null, seatBtn = null, seatBar = null, seatSt = '', spaceG = null, planetM = null, moonM = null, shk = 0, nextBurn = 25, burnEnd = 0, portal = null, pbeam = null, pU = null, portalSt = { o: 0 }, portalArmed = true, psuck = null, pulling = false, pullRoll = 0, pullTw = null;
  const eye = { h: 1.65 }, SEAT = { x: 0, z: -25, eye: 1.15 };
  const SP = [], SC = [], SI = [], blips = Array.from({ length: 6 }, () => [Math.random() * 160 - 80, Math.random() * 160 - 80]);

  // Semua dinding, lantai trim, dan perabot statis digabung jadi satu mesh (hemat baterai)
  function box(w, h, d, x, y, z, color, emit) {
    const c = new T.Color(color), x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    [[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],.92], [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],.92], [[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],.8],
     [[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],.8], [[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],1], [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],.6]].forEach(f => {
      const n = SP.length / 3, k = emit ? 1 : f[4];
      for (let i = 0; i < 4; i++) { SP.push(f[i][0], f[i][1], f[i][2]); SC.push(c.r * k, c.g * k, c.b * k); }
      SI.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
  }
  function flush() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(SP, 3)); g.setAttribute('color', new T.Float32BufferAttribute(SC, 3)); g.setIndex(SI);
    scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  }
  function gradTex(radial) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = radial ? x.createRadialGradient(64, 64, 0, 64, 64, 64) : x.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(120,235,255,.95)'); g.addColorStop(1, 'rgba(40,140,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }
  const glow = (color, map, opacity) => new T.MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  function textTex(text, color, w, h, size) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = '#050b1a'; x.fillRect(0, 0, w, h); x.strokeStyle = color; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + size + 'px "Space Grotesk",sans-serif'; x.fillText(text, w / 2, h / 2 + 4);
    return new T.CanvasTexture(c);
  }
  function sign(text, color, x, y, z, ry, w) {
    const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({ map: textTex(text, color, 512, 128, 54) }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  }
  function iconTex(it) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d');
    x.fillStyle = '#0a1d35'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#9ff3ff'; x.textAlign = 'center'; x.font = '110px sans-serif'; x.fillText(it.icon, 128, 180);
    return new T.CanvasTexture(c);
  }
  // Tulisan hologram: judul + keterangan, dengan garis scan
  function holoText(title, sub) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'), F = n => '700 ' + n + 'px "Space Grotesk",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#3ad5ff'; x.shadowBlur = 16;
    let lines = [title], size = 56; x.font = F(size);
    if (x.measureText(title).width > 470) { const w = title.split(' '), h = Math.ceil(w.length / 2); lines = [w.slice(0, h).join(' '), w.slice(h).join(' ')]; size = 44; }
    x.font = F(size);
    while (lines.some(l => x.measureText(l).width > 480) && size > 24) { size -= 2; x.font = F(size); }
    x.fillStyle = '#c9fbff'; lines.forEach((l, i) => x.fillText(l, 256, lines.length === 1 ? 78 : 50 + i * 46));
    x.font = '400 30px "Space Grotesk",sans-serif'; x.fillStyle = '#7fdcff'; x.fillText(sub || '', 256, 152);
    x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.35)';
    for (let y = 0; y < 192; y += 4) x.fillRect(0, y, 512, 1.5);
    return new T.CanvasTexture(c);
  }
  // Layar kokpit
  function screenTex(kind) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#031018'; x.fillRect(0, 0, 256, 128); x.strokeStyle = x.fillStyle = '#2fe0c0'; x.lineWidth = 2; x.strokeRect(3, 3, 250, 122);
    if (kind === 0) for (let i = 0; i < 12; i++) { const h = 20 + Math.random() * 80; x.fillRect(14 + i * 19, 118 - h, 12, h); }
    else if (kind === 1) { x.beginPath(); for (let i = 0; i < 256; i += 4) x.lineTo(i, 64 + Math.sin(i * .09) * 30 * Math.sin(i * .02)); x.stroke(); }
    else if (kind === 2) for (let i = 0; i < 9; i++) { x.fillStyle = i % 4 ? '#2fe0c0' : '#ffc233'; x.fillRect(14, 14 + i * 12, 40 + Math.random() * 170, 6); }
    else { [20, 40, 60].forEach(r => { x.beginPath(); x.arc(128, 64, r, 0, 6.283); x.stroke(); }); x.fillStyle = '#ffc233'; x.fillRect(150, 50, 7, 7); }
    return new T.CanvasTexture(c);
  }
  function screen(tex, x, y, z, ry, w, h) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, fog: false })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  }
  function drawRadar(t) {
    const x = rctx; x.fillStyle = '#031018'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#2fe0c0'; x.lineWidth = 2;
    [30, 60, 90, 120].forEach(r => { x.beginPath(); x.arc(128, 128, r, 0, 6.283); x.stroke(); });
    x.beginPath(); x.moveTo(8, 128); x.lineTo(248, 128); x.moveTo(128, 8); x.lineTo(128, 248); x.stroke();
    for (let k = 0; k < 14; k++) { const a = t * 1.5 - k * .06; x.strokeStyle = 'rgba(47,224,192,' + (.55 - k * .04) + ')'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); x.stroke(); }
    x.fillStyle = '#ffc233'; blips.forEach(b => x.fillRect(125 + b[0], 125 + b[1], 6, 6));
    radarTex.needsUpdate = true;
  }

  const frag = `uniform sampler2D map; uniform float time; uniform float glitch; uniform float act; varying vec2 vUv;
    void main(){
      vec2 uv = vUv;
      float g = glitch * step(.5, fract(sin(floor(uv.y*28.) + floor(time*18.)) * 43758.5453));
      uv.x += g * .06 * sin(time*40.);
      vec3 c = texture2D(map, uv).rgb;
      float l = dot(c, vec3(.299,.587,.114));
      vec3 holo = mix(c * 1.2, vec3(.55,.95,1.) * (.3 + l), .1);
      float scan = .9 + .1 * sin(vUv.y*220. + time*4.);
      float edge = smoothstep(0.,.06,vUv.x) * smoothstep(1.,.94,vUv.x) * smoothstep(0.,.05,vUv.y) * smoothstep(1.,.95,vUv.y);
      float flick = .93 + .07 * sin(time*37.) * sin(time*11.);
      gl_FragColor = vec4(holo * scan * flick * (.55 + .6*act) + vec3(0.,.1,.14)*glitch, .95 * edge * (.5 + .5*act));
    }`;

  function addItem(type, i, x, z) {
    const item = data[type][i], g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    box(2.8, .022, 2.8, x, .011, z, BAY);
    const base = new T.Mesh(new T.CylinderGeometry(.5, .6, .2, 24), new T.MeshBasicMaterial({ color: 0x1a2a4a })); base.position.y = .1; g.add(base);
    const disc = new T.Mesh(new T.CircleGeometry(1.3, 32), glow(0xffffff, gradR, .5)); disc.rotation.x = -Math.PI / 2; disc.position.y = .03; g.add(disc);
    const ring = new T.Mesh(new T.RingGeometry(.62, .7, 48), glow(type === 'music' ? 0x6ceaff : type === 'movies' ? 0xffb15c : 0xa99aff, null, .5)); ring.rotation.x = -Math.PI / 2; ring.position.y = .22; g.add(ring);
    const beam = new T.Mesh(new T.CylinderGeometry(.2, .5, 1.5, 24, 1, true), glow(0xffffff, gradL, .2)); beam.position.y = .95; g.add(beam);
    const mat = new T.ShaderMaterial({ uniforms: { map: { value: iconTex(item) }, time: { value: 0 }, glitch: { value: 0 }, act: { value: 0 } },
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: frag });
    const plane = new T.Mesh(new T.PlaneGeometry(1, 1), mat); plane.scale.set(1.2, 1.5, 1);
    plane.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1, 1)), new T.LineBasicMaterial({ color: 0x7ff0ff, transparent: true, opacity: .4 })));
    const hg = new T.Group(); hg.add(plane); hg.position.y = 1.75; g.add(hg);
    const tm = new T.Mesh(new T.PlaneGeometry(1.5, .5625), new T.MeshBasicMaterial({ map: holoText(item.title, type === 'music' ? item.artist : item.subtitle),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: .6 }));
    tm.position.y = 1.2; hg.add(tm);
    items.push({ type, i, item, x, z, ring, mat, plane, hg, tm, act: 0, req: false });
  }
  function loadTex(it) {
    it.req = true;
    loader.load(it.item.img, tex => {
      tex.minFilter = T.LinearFilter; it.mat.uniforms.map.value = tex;
      const asp = tex.image.width / tex.image.height, w = Math.min(1.5, 1.5 * asp); it.plane.scale.set(w, w / asp, 1); it.tm.position.y = w / asp / 2 + .45;
    }, undefined, () => {});
  }

  function build() {
    renderer = new T.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2 });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    scene = new T.Scene(); scene.background = new T.Color(0x02040a); scene.fog = new T.Fog(0xdde5ee, 18, 80);
    cam = new T.PerspectiveCamera(68, 1, .1, 700); cam.rotation.order = 'YXZ'; loader = new T.TextureLoader();
    gradR = gradTex(true); gradL = gradTex(false);

    // luar angkasa (terlihat lewat jendela kokpit)
    const sp = [];
    for (let i = 0; i < 1800; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u); sp.push(Math.cos(a) * r * 300, u * 300, Math.sin(a) * r * 300); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ color: 0xcfe6ff, size: 2, sizeAttenuation: false, fog: false })); scene.add(stars);
    spaceG = new T.Group(); scene.add(spaceG);   // planet, bulan, dan nebula: ikut 'bergerak' saat stasiun melayang
    const pc = document.createElement('canvas'); pc.width = 512; pc.height = 256; const px = pc.getContext('2d');
    for (let y = 0; y < 256; y += 4) { px.fillStyle = 'hsl(' + (205 + Math.sin(y * .08) * 18) + ',60%,' + (40 + Math.sin(y * .21) * 14) + '%)'; px.fillRect(0, y, 512, 4); }
    const planet = new T.Mesh(new T.SphereGeometry(30, 40, 28), new T.MeshBasicMaterial({ map: new T.CanvasTexture(pc), fog: false })); planet.position.set(-34, 16, 170); spaceG.add(planet); planetM = planet;
    const prings = new T.Mesh(new T.RingGeometry(42, 60, 80), new T.MeshBasicMaterial({ color: 0xd8c7a0, transparent: true, opacity: .55, side: T.DoubleSide, fog: false }));
    prings.position.copy(planet.position); prings.rotation.x = -1.25; spaceG.add(prings);
    const moon = new T.Mesh(new T.SphereGeometry(5, 20, 14), new T.MeshBasicMaterial({ color: 0xb5bcc8, fog: false })); moon.position.set(44, 26, 140); spaceG.add(moon); moonM = moon;
    // awan nebula berjarak terbatas (parallax saat berjalan di kokpit) + debu melayang di udara
    [[0x7a4cff, 30, 30, 235, 230], [0x2fd0ff, -95, 8, 262, 200], [0xff7a3a, 70, -14, 205, 150]].forEach(n => {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: gradR, color: n[0], transparent: true, opacity: .28, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
      sp.position.set(n[1], n[2], n[3]); sp.scale.set(n[4], n[4] * .7, 1); spaceG.add(sp);
    });
    const dp = [], dsz = []; for (let i = 0; i < 170; i++) { dp.push(Math.random() * 20 - 10, Math.random() * 6 - 1, Math.random() * 20 - 10); dsz.push(.6 + Math.random() * 1.4); }
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3)); dg.setAttribute('sz', new T.Float32BufferAttribute(dsz, 1));
    dust = new T.Points(dg, new T.ShaderMaterial({ uniforms: { cp: { value: new T.Vector3() }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'uniform vec3 cp; uniform float t; attribute float sz; varying float vA; void main(){ vec3 p = position + vec3(t * .04, sin(t * .3 + position.x * 3.) * .25, cos(t * .25 + position.z * 2.) * .2); vec3 d = mod(p - cp + vec3(10., 3., 10.), vec3(20., 6., 20.)) - vec3(10., 3., 10.); vec4 mv = viewMatrix * vec4(cp + d, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(sz * 90. / max(.5, -mv.z), 1., 5.); vA = (1. - smoothstep(5., 10., length(d))) * (.25 + .35 * fract(sin(position.x * 91.7) * 4375.5)); }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(.75, .9, 1., vA * (1. - r * 2.)); }' }));
    dust.frustumCulled = false; scene.add(dust);

    // lantai
    const floorTex = (rx, rz) => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      x.fillStyle = '#cbd3dc'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#9aa6b5'; x.lineWidth = 4; x.strokeRect(0, 0, 128, 128);
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, rz); return t;
    };
    const floor = (x0, x1, z0, z1) => {
      const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), new T.MeshBasicMaterial({ map: floorTex((x1 - x0) / 2, (z1 - z0) / 2) }));
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); scene.add(m); floors.push(m); if (window.hofFX) hofFX.patchFloor(m.material);
    };
    floor(-10, 10, -10, 10); floor(-40, -10, -8, 8); floor(10, 40, -8, 8); floor(-8, 8, -40, -10); floor(-10, 10, 10, 34);
    // langit-langit + lampu panel
    [[-10, 10, -10, 10], [-40, -10, -8, 8], [10, 40, -8, 8], [-8, 8, -40, -10, 5], [-10, 10, 10, 34]].forEach(r => {
      box(r[1] - r[0], .2, r[3] - r[2], (r[0] + r[1]) / 2, 5.1 + (r[4] || 0), (r[2] + r[3]) / 2, 0xf3f6fa);
      for (let x = r[0] + 3; x < r[1]; x += 6) for (let z = r[2] + 3; z < r[3]; z += 6) box(2, .05, 2, x, 4.97 + (r[4] || 0), z, 0xeefcff, true);
    });
    // dinding (gw > 0 = ada celah pintu)
    const wall = (ax, fixed, a, b, gc, gw, hh = 5) => {
      const seg = (s0, e0, y0, y1) => {
        if (e0 - s0 < .01) return; const len = e0 - s0, mid = (s0 + e0) / 2, h = y1 - y0;
        if (ax === 'x') box(len, h, .4, mid, y0 + h / 2, fixed, WALL); else box(.4, h, len, fixed, y0 + h / 2, mid, WALL);
      };
      if (gw) { seg(a, gc - gw / 2, 0, hh); seg(gc + gw / 2, b, 0, hh); seg(gc - gw / 2, gc + gw / 2, 3.3, hh); } else seg(a, b, 0, hh);
    };
    wall('x', -10, -10.2, 10.2, 0, 3.2); wall('x', 10, -10.2, 10.2, 0, 3.2); wall('z', -10, -10.2, 10.2, 0, 3.2); wall('z', 10, -10.2, 10.2, 0, 3.2);
    wall('x', -8, -40, -10); wall('x', 8, -40, -10); wall('z', -40, -8, 8);
    wall('x', -8, 10, 40); wall('x', 8, 10, 40); wall('z', 40, -8, 8);
    wall('z', -8, -40, -10, 0, 0, 10); wall('z', 8, -40, -10, 0, 0, 10); wall('x', -40, -8, 8, 0, 0, 10);
    box(16.4, 5, .4, 0, 7.5, -10, WALL);   // dinding depan ruang Film di atas tinggi lobi
    wall('z', -10, 10, 34); wall('z', 10, 10, 34);
    box(20.4, 1.3, .4, 0, .65, 34, WALL); box(20.4, 1, .4, 0, 4.5, 34, WALL); box(2, 5, .4, -9.2, 2.5, 34, WALL); box(2, 5, .4, 9.2, 2.5, 34, WALL);   // dinding jendela kokpit
    [1.3, 4].forEach(y => box(16.4, .08, .1, 0, y, 33.8, 0x6ceaff, true)); [-8.2, 8.2].forEach(x => box(.08, 2.7, .1, x, 2.65, 33.8, 0x6ceaff, true));
    // garis lampu aksen
    const strip = (x0, x1, z0, z1, c) => [z0 + .22, z1 - .22].forEach(z => { box(x1 - x0, .06, .06, (x0 + x1) / 2, .14, z, c, true); box(x1 - x0, .06, .06, (x0 + x1) / 2, 4.75, z, c, true); });
    strip(-10, 10, -10, 10, 0x9fdcff); strip(-40, -10, -8, 8, 0x4fe3ff); strip(10, 40, -8, 8, 0xb59cff); strip(-10, 10, 10, 34, 0x5dffa0);
    [-7.78, 7.78].forEach(x => { box(.06, .06, 30, x, .14, -25, 0xffb15c, true); box(.06, .06, 30, x, 9.75, -25, 0xffb15c, true); });
    for (let k = 0; k < 6; k++) { [-7.8, 7.8].forEach(z => { box(.5, 5, .4, -12.25 - 5.5 * k, 2.5, z, TRIM); box(.5, 5, .4, 12.25 + 5.5 * k, 2.5, z, TRIM); }); }
    for (let k = 0; k < 4; k++) [-7.8, 7.8].forEach(x => box(.4, 10, .5, x, 5, -12.5 - 7 * k, TRIM));

    // pintu otomatis: terbuka sendiri kalau didekati
    const addDoor = (cx, cz, ax, color) => {
      const X = ax === 'x', k = X ? 'x' : 'z';
      const mk = off => {
        const g = new T.Group();
        g.add(new T.Mesh(new T.BoxGeometry(X ? 1.6 : .25, 3.3, X ? .25 : 1.6), new T.MeshBasicMaterial({ color: 0xc3cdd8 })));
        const e = new T.Mesh(new T.BoxGeometry(X ? .08 : .27, 3.3, X ? .27 : .08), new T.MeshBasicMaterial({ color })); e.position[k] = off; g.add(e);
        g.position.set(cx, 1.65, cz); scene.add(g); return g;
      };
      const d = { cx, cz, ax, a: mk(.8), b: mk(-.8), open: 0, want: 0 }; doors.push(d);
      rects.push(X ? { x0: cx - 1.3, x1: cx + 1.3, z0: cz - .9, z1: cz + .9, door: d } : { x0: cx - .9, x1: cx + .9, z0: cz - 1.3, z1: cz + 1.3, door: d });
    };
    addDoor(0, -10, 'x', 0xffb15c); addDoor(-10, 0, 'z', 0x4fe3ff); addDoor(10, 0, 'z', 0xb59cff); addDoor(0, 10, 'x', 0x5dffa0);
    sign('MOVIE ARCHIVE', '#ffb15c', 0, 4.2, -9.75, 0, 3.2); sign('MUSIC ARCHIVE', '#6ceaff', -9.75, 4.2, 0, Math.PI / 2, 3.2);
    sign('GAMING ARCHIVE', '#b59cff', 9.75, 4.2, 0, -Math.PI / 2, 3.2); sign('COCKPIT', '#5dffa0', 0, 4.2, 9.75, Math.PI, 3.2);
    sign('MUSIC ARCHIVE', '#6ceaff', -39.75, 3.4, 0, Math.PI / 2, 5); sign('GAMING ARCHIVE', '#b59cff', 39.75, 3.4, 0, -Math.PI / 2, 5); sign('MOVIE ARCHIVE', '#ffb15c', 0, 9.6, -39.75, 0, 3.6);

    // lobi: panggung tengah, penunjuk arah di lantai, pilar, dan bola dunia hologram
    box(5, .15, 5, 0, .075, 0, 0x1b2a45);
    [[0, -5.75, .3, 7.5, 0xffb15c], [0, 5.75, .3, 7.5, 0x5dffa0], [-5.75, 0, 7.5, .3, 0x4fe3ff], [5.75, 0, 7.5, .3, 0xb59cff]].forEach(a => box(a[2], .02, a[3], a[0], .012, a[1], a[4], true));
    [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].forEach(p => { box(.9, 5, .9, p[0], 2.5, p[1], 0xd2dae3); box(.12, 5, .12, p[0], 2.5, p[1] + (p[1] < 0 ? .5 : -.5), 0x6ceaff, true); });
    const dring = new T.Mesh(new T.RingGeometry(2, 2.2, 64), glow(0x6ceaff, null, .8)); dring.rotation.x = -Math.PI / 2; dring.position.y = .17; scene.add(dring);
    globe = new T.Mesh(new T.IcosahedronGeometry(1, 2), new T.MeshBasicMaterial({ color: 0x38c8ff, wireframe: true })); globe.position.y = 1.7; scene.add(globe);
    // portal Warp of Time: lingkaran lobi terbuka setelah kode rahasia di kokpit berhasil (terowongan berpusar + partikel tersedot)
    pU = { t: { value: 0 }, o: { value: 0 } };
    const VW = 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
    const NZ = 'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); } float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return v; }';
    portal = new T.Mesh(new T.CircleGeometry(2, 64), new T.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: VW,
      fragmentShader: 'uniform float t, o; varying vec2 vU; ' + NZ + ' void main(){ float r = length(vU); if (r > 1. || o < .01) discard; float ang = atan(vU.y, vU.x); float k = smoothstep(r - .12, r + .04, o * 1.12); float dep = 1. / (r * 1.5 + .08); vec2 tc = vec2(ang * .955 + dep * .45 + t * .25, dep * 1.3 - t * 1.6); float f = fbm(tc * vec2(1.3, 1.)); vec3 col = mix(vec3(.01, 0., .06), vec3(.12, .25, .8), smoothstep(.35, .8, f)) + vec3(.4, .9, 1.) * pow(f, 4.) * .9; col += vec3(.9, .45, .2) * pow(1. - smoothstep(0., .2, abs(f - .55)), 2.) * .25; col = mix(col, vec3(.85, .95, 1.), pow(max(0., 1. - r * 2.2), 2.5)); col += vec3(.5, .8, 1.) * smoothstep(.8, .96, r) * (1. - smoothstep(.96, 1., r)) * 1.4; gl_FragColor = vec4(col, k * (1. - smoothstep(.97, 1., r))); }' }));
    portal.rotation.x = -Math.PI / 2; portal.position.y = .19; portal.visible = false; scene.add(portal);
    pbeam = new T.Mesh(new T.CylinderGeometry(1.95, 1.95, 4.9, 48, 1, true), new T.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'varying vec2 vA; void main(){ vA = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float t, o; varying vec2 vA; void main(){ float st = .5 + .5 * sin(vA.x * 60. + t * 2.5 + vA.y * 8.); gl_FragColor = vec4(.4, .85, 1., o * (1. - vA.y) * (.04 + .1 * st)); }' }));
    pbeam.position.y = 2.64; pbeam.visible = false; scene.add(pbeam);
    const NP = 260, ps = new Float32Array(NP * 3); for (let i = 0; i < ps.length; i++) ps[i] = Math.random();
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('seed', new T.Float32BufferAttribute(ps, 3));
    psuck = new T.Points(pg, new T.ShaderMaterial({ uniforms: pU, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'uniform float t, o; attribute vec3 seed; varying float vA; void main(){ float ph = fract(seed.x + t * (.12 + .1 * seed.y)); float r = 5.2 * pow(1. - ph, 1.7) + .15; float a = seed.z * 6.2832 + 2.2 / (r + .35) + t * .6; vec3 p = vec3(cos(a) * r, (1. - ph) * (.3 + seed.y * 2.2) * smoothstep(.2, 2., r) + .08, sin(a) * r); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((1.2 + seed.y * 2.) * 60. / max(.5, -mv.z), 1., 6.); vA = o * smoothstep(0., .08, ph) * (1. - smoothstep(.85, 1., ph)); }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(.55, .9, 1., vA * (1. - d * 2.)); }' }));
    psuck.position.y = .17; psuck.frustumCulled = false; psuck.visible = false; scene.add(psuck);
    titleG = new T.Group(); titleG.position.y = 3.5;
    titleG.add(new T.Mesh(new T.PlaneGeometry(3.9, 1.6), new T.MeshBasicMaterial({ color: BAY, transparent: true, opacity: .88, side: T.DoubleSide })));
    const tt = new T.Mesh(new T.PlaneGeometry(3.6, 1.35), new T.MeshBasicMaterial({ map: holoText('HALL OF FAME', 'A part of my universe'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
    tt.position.z = .02; titleG.add(tt); scene.add(titleG);

    // ruang Musik / Game / Film: ceruk gelap di dinding + hologram + bangku
    const bayZ = (x, z) => { box(3.6, 4.2, .15, x, 2.1, z, BAY); box(3.6, .07, .17, x, 4.2, z, 0x5fd8ff, true); };
    const bayX = (x, z) => { box(.15, 4.2, 3.6, x, 2.1, z, BAY); box(.17, .07, 3.6, x, 4.2, z, 0xffb15c, true); };
    const bench = (x, z, w, d) => { box(w, .45, d, x, .225, z, 0x7a8799); box(w, .08, d, x, .49, z, 0xdfe5ec); blocks.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); };
    data.music.forEach((_, i) => { const n = i < 5, x = n ? -15 - 5.5 * i : -17.75 - 5.5 * (i - 5), z = n ? -5.4 : 5.4; addItem('music', i, x, z); bayZ(x, n ? -7.75 : 7.75); });
    data.games.forEach((_, i) => { const n = i < 4, x = n ? 15 + 5.5 * i : 17.75 + 5.5 * (i - 4), z = n ? -5.4 : 5.4; addItem('games', i, x, z); bayZ(x, n ? -7.75 : 7.75); });
    // bioskop: layar raksasa 16:9 di dinding belakang (ruang Film dibuat tinggi 10 m), proyektor menembakkan sinar ke layar
    box(14.4, 8.4, .08, 0, 4.9, -39.76, DK2);
    const cm = new T.MeshBasicMaterial({ map: textTex('MOVIE ARCHIVE', '#ffb15c', 512, 288, 44), transparent: true, opacity: 0, fog: false }), cs = new T.Mesh(new T.PlaneGeometry(13.87, 7.8), cm);
    cs.position.set(0, 4.9, -39.7); cs.visible = false; scene.add(cs);
    const cg = new T.Mesh(new T.PlaneGeometry(24, 14), glow(0xffb15c, gradR, 0)); cg.position.set(0, 4.9, -39.72); cg.visible = false; scene.add(cg);
    vtex = new T.VideoTexture(vid); vtex.minFilter = vtex.magFilter = T.LinearFilter;
    // proyektor tergantung di langit-langit: dekati untuk memilih film
    const PX = 0, PY = 4.9, PZ = -14.5;
    box(.12, 5.2, .12, PX, 7.5, PZ, GR); box(.8, .38, 1.1, PX, PY, PZ, 0xe8edf3); box(.84, .06, 1.14, PX, PY + .22, PZ, DK); box(.2, .2, .08, PX, PY, PZ - .58, 0xfff0d0, true);
    [-.28, .28].forEach(x => box(.06, .06, .5, PX + x, PY - .22, PZ, 0xffb15c, true));
    const bg = new T.CylinderGeometry(1, .02, 1, 4, 1, true); bg.rotateY(Math.PI / 4);   // limas persegi: sinar berbentuk persegi panjang seukuran layar
    const beam = new T.Mesh(bg, new T.MeshBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
    beam.scale.set(6.93 / .7071, 24.6, 3.9 / .7071); beam.rotation.x = -Math.PI / 2; beam.position.set(PX, PY, -27.4); beam.visible = false; scene.add(beam);
    const pring = new T.Mesh(new T.RingGeometry(1.35, 1.5, 56), glow(0xffb15c, null, .5)); pring.rotation.x = -Math.PI / 2; pring.position.set(PX, .03, PZ); scene.add(pring);
    const plabel = new T.Mesh(new T.PlaneGeometry(1.5, .5625), new T.MeshBasicMaterial({ map: holoText('PROJECTOR', 'Dekati untuk pilih film'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: .85 }));
    plabel.position.set(PX, 1.25, PZ); scene.add(plabel);
    // lampu ruang Film: lapisan gelap di dalam ruangan (layar & lampu lantai tetap terang); kursi tunggal menghadap layar
    dk = new T.Mesh(new T.BoxGeometry(15.1, 9.88, 29.49), new T.MeshBasicMaterial({ color: 0x02040a, transparent: true, opacity: 0, depthWrite: false, side: T.BackSide, fog: false }));
    dk.position.set(0, 4.96, -24.995); dk.visible = false; dk.renderOrder = -5; scene.add(dk);
    for (let z = -13; z > -39; z -= 3.2) [-7.25, 7.25].forEach(x => box(.1, .05, .35, x, .06, z, 0xffb15c, true));
    const CR = 0x7a1f2b, CD = 0x2a1014, CM = 0x1b2230, sx = SEAT.x, sz = SEAT.z;
    box(.54, .14, .5, sx, .48, sz, CR); box(.54, .8, .12, sx, .95, sz + .28, CR); box(.4, .22, .14, sx, 1.45, sz + .28, CD);
    [-.31, .31].forEach(x => { box(.08, .45, .5, sx + x, .5, sz, CD); box(.12, .06, .56, sx + x, .75, sz, CR); });
    box(.14, .3, .14, sx, .2, sz + .04, CM); box(.55, .04, .55, sx, .02, sz + .04, CM);
    blocks.push({ x0: sx - .5, x1: sx + .5, z0: sz - .45, z1: sz + .5 });
    sring = new T.Mesh(new T.RingGeometry(.72, .8, 40), glow(0xffb15c, null, .5)); sring.rotation.x = -Math.PI / 2; sring.position.set(sx, .035, sz + .04); scene.add(sring);
    cine = { cm, cs, cg, beam, a: 0, on: 0, pring, plabel, PX, PZ };
    [-18, -26, -34].forEach(x => { bench(x, 0, 3.2, 1); bench(-x, 0, 3.2, 1); });

    // kokpit: jendela besar, konsol, kursi pilot, layar, meja navigasi
    box(17, 1.1, 2.6, 0, .55, 32.4, DK); box(17.2, .1, 2.8, 0, 1.12, 32.4, GR); box(17, .9, 1.6, 0, 4.45, 33.1, DK2);
    blocks.push({ x0: -8.7, x1: 8.7, z0: 30.9, z1: 33.8 });
    for (let k = 0; k < 28; k++) box(.14, .05, .14, -8 + k * .6, 4.0, 32.5, LED[k % 4], true);
    for (let k = 0; k < 48; k++) box(.12, .04, .12, -8 + Math.random() * 16, 1.18, 31.5 + Math.random() * 1.6, LED[k % 4], true);
    for (let k = 0; k < 17; k++) box(.5, .03, .3, -8 + k, .02, 30.6, k % 2 ? 0x222831 : 0xffc233);
    [-2.6, 2.6].forEach(x => {
      box(1.3, .5, 1.3, x, .75, 27.5, DK); box(.35, .5, .35, x, .25, 27.5, GR); box(1.3, 1.7, .3, x, 1.65, 26.8, DK); box(.6, .5, .25, x, 2.7, 26.8, DK2);
      box(.2, .2, 1, x - .75, 1.15, 27.6, DK2); box(.2, .2, 1, x + .75, 1.15, 27.6, DK2);
      box(.5, .3, .5, x, 1.25, 30, DK2); box(.1, .55, .1, x, 1.7, 30, GR); box(.25, .12, .25, x, 2.0, 30, 0xff5d5d, true);
      blocks.push({ x0: x - .75, x1: x + .75, z0: 26.5, z1: 28.3 }, { x0: x - .4, x1: x + .4, z0: 29.6, z1: 30.4 });
    });
    [-1, 1].forEach(s => [22, 28].forEach(z => {
      box(1, 1.1, 5, s * 9.2, .55, z, DK); box(1.1, .08, 5.2, s * 9.2, 1.12, z, GR);
      blocks.push({ x0: s > 0 ? 8.6 : -9.8, x1: s > 0 ? 9.8 : -8.6, z0: z - 2.5, z1: z + 2.5 });
      screen(screenTex((z + (s > 0 ? 1 : 0)) % 4), s * 9.55, 1.9, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 3.4, 1.4);
      for (let k = 0; k < 10; k++) box(.12, .04, .12, s * 9.2 + (Math.random() - .5) * .6, 1.18, z + (Math.random() - .5) * 4.5, LED[k % 4], true);
    }));
    [-6.2, -3.1, 3.1, 6.2].forEach((x, i) => screen(screenTex(i), x, 1.85, 31.15, Math.PI, 2.8, 1.2));
    const rc = document.createElement('canvas'); rc.width = rc.height = 256; rctx = rc.getContext('2d'); radarTex = new T.CanvasTexture(rc); screen(radarTex, 0, 1.95, 31.15, Math.PI, 1.8, 1.8);
    box(2.6, .9, 2.6, 0, .45, 18, GR); box(2.4, .08, 2.4, 0, .94, 18, DK2); blocks.push({ x0: -1.4, x1: 1.4, z0: 16.6, z1: 19.4 });
    const tring = new T.Mesh(new T.RingGeometry(.8, .9, 48), glow(0x6ceaff, null, .9)); tring.rotation.x = -Math.PI / 2; tring.position.set(0, .99, 18); scene.add(tring);
    globe2 = new T.Mesh(new T.IcosahedronGeometry(.7, 1), new T.MeshBasicMaterial({ color: 0x38c8ff, wireframe: true })); globe2.position.set(0, 1.9, 18); scene.add(globe2);
    sign('NAVIGATION', '#5dffa0', 0, 3.6, 10.8, Math.PI, 3.2);

    flush(); built = true; resize();
  }
  function resize() { if (!built) return; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize);

  // ----- Suara -----
  const audio = new Audio(); audio.loop = true;
  let muted = false, fadeT = 0, atok = 0;
  function fade(to, ms, done) {
    clearInterval(fadeT); const from = audio.volume, st = Date.now();
    fadeT = setInterval(() => { const k = Math.min(1, (Date.now() - st) / ms); audio.volume = from + (to - from) * k; if (k === 1) { clearInterval(fadeT); if (done) done(); } }, 40);
  }
  function playTrack(i) {
    const my = ++atok;
    fade(0, 200, () => {
      if (my !== atok) return;
      audio.pause(); audio.src = 'musik/musik' + (i + 1) + '.mp3'; audio.currentTime = 0;
      const p = audio.play(); if (p) p.then(() => { if (my === atok) fade(.9, 900); }).catch(() => {});
    });
  }
  function stopTrack() { atok++; fade(0, 400, () => audio.pause()); }

  // Efek suara pintu otomatis (disintesis, tanpa file): desis udara + dengung servo, plus "klak" saat menutup
  let ac, nbuf;
  function sfx(open) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, D = .55;
      if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate * D | 0, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain();
      n.buffer = nbuf; bp.type = 'bandpass'; bp.Q.value = .8;
      bp.frequency.setValueAtTime(open ? 900 : 3200, t); bp.frequency.exponentialRampToValueAtTime(open ? 3200 : 700, t + D);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .08); g.gain.exponentialRampToValueAtTime(.0001, t + D);
      n.connect(bp); bp.connect(g); g.connect(ac.destination); n.start(t);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(open ? 130 : 340, t); o.frequency.exponentialRampToValueAtTime(open ? 340 : 130, t + D * .8);
      og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.045, t + .06); og.gain.exponentialRampToValueAtTime(.0001, t + D * .85);
      o.connect(og); og.connect(ac.destination); o.start(t); o.stop(t + D);
      if (!open) {
        const k = ac.createOscillator(), kg = ac.createGain(); k.type = 'square'; k.frequency.setValueAtTime(95, t + .42);
        kg.gain.setValueAtTime(.0001, t + .42); kg.gain.exponentialRampToValueAtTime(.12, t + .43); kg.gain.exponentialRampToValueAtTime(.0001, t + .55);
        k.connect(kg); kg.connect(ac.destination); k.start(t + .42); k.stop(t + .56);
      }
    } catch (e) {}
  }
  window.doorSfx = sfx;
  function pullSfx() {   // suara tersedot ke portal
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, D = 2, nb = ac.createBuffer(1, ac.sampleRate * (D + .3) | 0, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); n.buffer = nb; bp.type = 'bandpass'; bp.Q.value = .8;
      bp.frequency.setValueAtTime(150, t); bp.frequency.exponentialRampToValueAtTime(4200, t + D * .95);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32, t + D * .9); g.gain.exponentialRampToValueAtTime(.0001, t + D + .2);
      o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(520, t + D * .95); og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.14, t + D * .9); og.gain.exponentialRampToValueAtTime(.0001, t + D + .2);
      n.connect(bp); bp.connect(g); g.connect(ac.destination); o.connect(og); og.connect(ac.destination); n.start(t); o.start(t); o.stop(t + D + .3);
    } catch (e) {}
  }
  function burnSfx() {   // dengung pendorong stasiun
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime, D = 3.4, nb = ac.createBuffer(1, ac.sampleRate * D | 0, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb; lp.type = 'lowpass';
      lp.frequency.setValueAtTime(90, t); lp.frequency.linearRampToValueAtTime(260, t + D * .5); lp.frequency.linearRampToValueAtTime(90, t + D);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + D * .45); g.gain.exponentialRampToValueAtTime(.0001, t + D);
      n.connect(lp); lp.connect(g); g.connect(ac.destination); n.start(t);
    } catch (e) {}
  }

  // Ambience stasiun: dengung mesin rendah yang bergelombang + desis ventilasi (disintesis)
  let amb = null;
  function ambStart() {
    if (amb) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const g = ac.createGain(), lp = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain();
      g.gain.value = 0; g.connect(ac.destination); lp.type = 'lowpass'; lp.frequency.value = 240; lp.connect(g);
      o1.type = 'sawtooth'; o1.frequency.value = 46; o2.type = 'sine'; o2.frequency.value = 69.3; lfo.frequency.value = .07; lg.gain.value = 80;
      lfo.connect(lg); lg.connect(lp.frequency); o1.connect(lp); o2.connect(lp);
      const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ns = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain(); ns.buffer = nb; ns.loop = true; bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = .3; ng.gain.value = .12;
      ns.connect(bp); bp.connect(ng); ng.connect(g); [o1, o2, lfo, ns].forEach(n => n.start());
      g.gain.setTargetAtTime(muted ? 0 : .09, ac.currentTime, 1.2); amb = { g, nodes: [o1, o2, lfo, ns] };
    } catch (e) {}
  }
  function ambStop() {
    if (!amb) return; const a = amb; amb = null;
    try { a.g.gain.setTargetAtTime(0, ac.currentTime, .3); } catch (e) {}
    setTimeout(() => a.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 1800);
  }

  // Layar bioskop: foto film tampil dulu, lalu diganti cuplikan film/filmN.mp4 kalau filenya ada
  const vid = document.createElement('video'); vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
  function setCine(map, asp) { const r = asp / (16 / 9); map.minFilter = T.LinearFilter; cine.cm.map = map; cine.cs.scale.set(Math.min(r, 1), Math.min(1 / r, 1), 1); }
  function playMovie(i) {
    if (!cine || i === curMovie) return;
    curMovie = i; const my = ++vtok, it = data.movies[i];
    setCine(textTex(it.title, '#ffb15c', 512, 288, 44), 16 / 9);
    loader.load(it.img, tex => { if (my === vtok && cine.cm.map !== vtex) setCine(tex, tex.image.width / tex.image.height); }, undefined, () => {});
    vid.onplaying = () => { if (my === vtok) setCine(vtex, vid.videoWidth / vid.videoHeight || 16 / 9); };
    vid.muted = muted; vid.src = 'film/film' + (i + 1) + '.mp4';
    const p = vid.play(); if (p) p.catch(() => {});
    cine.on = 1; setLights(false);
  }
  function stopMovie() { if (curMovie < 0) return; curMovie = -1; vtok++; cine.on = 0; setLights(true); }
  // Lampu ruang Film, kursi, dan tombol-tombolnya
  const pflash = document.createElement('div'); pflash.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:16'; hall.appendChild(pflash);
  function pullIn() {   // 'ketarik' ke portal: berputar makin cepat ke pusat, jatuh, FOV melebar, layar memutih, lalu Warp of Time
    const G = window.gsap; if (!G) { if (window.hofWarp) hofWarp.open(); return; }
    pulling = true; keys.w = keys.a = keys.s = keys.d = false; pullSfx();
    const a0 = Math.atan2(pos.z, pos.x), r0 = Math.hypot(pos.x, pos.z), p0 = pitch, pr = { k: 0 };
    pullTw = G.to(pr, { k: 1, duration: 1.9, ease: 'power2.in', onUpdate: () => {
      const k = pr.k, r = r0 * (1 - k * k * .9), a = a0 + k * k * 5.5;
      pos.x = Math.cos(a) * r; pos.z = Math.sin(a) * r; eye.h = 1.65 - 1.4 * k * k; pullRoll = k * k * 3.4; pitch = p0 + (-.5 - p0) * Math.min(1, k * 1.6);
      cam.fov = fovT = 68 + 48 * k * k; cam.updateProjectionMatrix(); shk = Math.max(shk, 2.2 * k); pflash.style.opacity = Math.max(0, (k - .72) / .28);
    }, onComplete: () => {
      if (window.hofWarp) hofWarp.open(); if (window.hofOnce) hofOnce.mark('portal');   // portal hanya bisa dipakai sekali per HP
      pos.x = 0; pos.z = 4; eye.h = 1.65; pullRoll = 0; pitch = 0; cam.fov = fovT = 68; cam.updateProjectionMatrix(); pulling = false;
      G.to(pflash, { opacity: 0, duration: 1.2, delay: .4 });
    } });
  }
  function pullOut() {   // kebalikan pullIn: setelah Warp of Time, ketarik keluar dari portal kembali ke lobi
    const G = window.gsap; if (!G || !cam) return;
    pulling = true; keys.w = keys.a = keys.s = keys.d = false; pflash.style.opacity = 1; pullSfx();
    const r0 = 4, a0 = Math.PI / 2, pr = { k: 1 };
    if (pullTw) pullTw.kill();
    pullTw = G.to(pr, { k: 0, duration: 1.8, ease: 'power2.out', onUpdate: () => {
      const k = pr.k, r = r0 * (1 - k * k * .9), a = a0 + k * k * 5.5;
      pos.x = Math.cos(a) * r; pos.z = Math.sin(a) * r; eye.h = 1.65 - 1.4 * k * k; pullRoll = k * k * 3.4; pitch = -.5 * Math.min(1, k * 1.6);
      cam.fov = fovT = 68 + 48 * k * k; cam.updateProjectionMatrix(); shk = Math.max(shk, 2.2 * k); pflash.style.opacity = Math.max(0, (k - .72) / .28);
    }, onComplete: () => { pos.x = 0; pos.z = r0; eye.h = 1.65; pullRoll = 0; pitch = 0; cam.fov = fovT = 68; cam.updateProjectionMatrix(); pulling = false; pflash.style.opacity = 0; } });
  }
  function setLights(on) { lampsOn = on; if (lightBtn) lightBtn.textContent = on ? '💡' : '🌙'; }
  function sit() {
    const G = window.gsap; if (seated || !G) return; seated = true; seatReady = false; keys.w = keys.a = keys.s = keys.d = false;
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); fovT = 56;
    seatPitch = Math.atan2(4.9 - SEAT.eye, Math.abs(-39.7 - SEAT.z));   // tepat ke tengah layar
    const o = { yaw, pitch };
    G.to(o, { yaw: 0, pitch: seatPitch, duration: 1.2, ease: 'power2.inOut', onUpdate: () => { yaw = o.yaw; pitch = o.pitch; } });
    G.to(pos, { x: SEAT.x, z: SEAT.z, duration: 1.2, ease: 'power2.inOut' });
    G.to(eye, { h: SEAT.eye, duration: 1.2, ease: 'power2.inOut', onComplete: () => { seatReady = true; } });
  }
  function stand() {
    const G = window.gsap; if (!seated || !seatReady || !G) return; seatReady = false; fovT = 68;
    G.to(pos, { x: SEAT.x, z: SEAT.z - .9, duration: .9, ease: 'power2.inOut' });
    G.to(eye, { h: 1.65, duration: .9, ease: 'power2.inOut', onComplete: () => { seated = false; } });
  }
  function seatAction() { if (seated) stand(); else if (Math.hypot(pos.x - SEAT.x, pos.z - SEAT.z) < 2.6) sit(); }
  function resetSeat() {
    if (window.gsap) gsap.killTweensOf([pos, eye]);
    if (seated) { pos.x = SEAT.x; pos.z = SEAT.z - .9; }
    seated = seatReady = false; eye.h = 1.65; fovT = 68; if (cam) { cam.fov = 68; cam.updateProjectionMatrix(); }
    seatSt = ''; setLights(true); [lightBtn, seatBtn, seatBar].forEach(b => b.style.display = 'none');
  }
  lightBtn = document.createElement('button'); lightBtn.className = 'room-btn'; lightBtn.type = 'button'; lightBtn.id = 'roomLight'; lightBtn.textContent = '💡';
  lightBtn.style.cssText = 'right:114px;padding:10px 14px;display:none'; lightBtn.addEventListener('click', () => setLights(!lampsOn)); $('roomUI').appendChild(lightBtn);
  const pill = txt => { const d = document.createElement('div'); d.className = 'fp-open'; d.setAttribute('role', 'button'); d.textContent = txt; return d; };
  seatBtn = pill('🪑 DUDUK'); seatBtn.addEventListener('click', seatAction); hall.appendChild(seatBtn);
  seatBar = document.createElement('div'); seatBar.style.cssText = 'position:absolute;right:max(18px,env(safe-area-inset-right));bottom:calc(max(24px,env(safe-area-inset-bottom)) + 52px);z-index:15;display:none;gap:8px';
  const bFilm = pill('🎞 FILM'), bPlay = pill('⏯');
  [bFilm, bPlay].forEach(b => { b.style.cssText = 'display:block;position:static'; seatBar.appendChild(b); }); hall.appendChild(seatBar);
  bFilm.addEventListener('click', () => { if (window.hofFilm && hofFilm.pick) hofFilm.pick(); });
  bPlay.addEventListener('click', () => { if (vid.paused) { const p = vid.play(); if (p) p.catch(() => {}); } else vid.pause(); });
  addEventListener('keydown', e => {
    if (!running || window.hofLocked) return; const k = e.key.toLowerCase();
    if (k === 'l' && pos.z < -10.8) setLights(!lampsOn); else if (k === 'e') seatAction();
  });
  $('roomSound').addEventListener('click', () => { muted = !muted; audio.muted = vid.muted = muted; if (amb) amb.g.gain.setTargetAtTime(muted ? 0 : .09, ac.currentTime, .1); $('roomSound').textContent = muted ? '🔇' : '🔊'; });
  function onNear(it) {
    if (!it) return stopTrack();
    it.mat.uniforms.glitch.value = 1;
    if (it.type === 'music') playTrack(it.i); else stopTrack();
    if (it.type !== 'movies') stopMovie();
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    const s = t / 1000, dt = Math.min(.05, (t - last) / 1000); last = t;
    yaw += ((keys.arrowleft ? 1 : 0) - (keys.arrowright ? 1 : 0)) * 1.8 * dt * (window.hofLocked ? 0 : 1);
    let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y - ext.y, st = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + joy.x + ext.x;
    if (seated && seatReady && Math.hypot(f, st) > .6) stand();   // gerakkan joystick / tombol jalan = berdiri
    if (window.hofLocked || seated || pulling) f = st = 0;
    const len = Math.hypot(f, st); if (len > 1) { f /= len; st /= len; }
    if (len > .05) {
      moved = true;
      const sp = 3.6 * dt, nx = pos.x + (-Math.sin(yaw) * f + Math.cos(yaw) * st) * sp, nz = pos.z + (-Math.cos(yaw) * f - Math.sin(yaw) * st) * sp;
      if (walk(nx, nz)) { pos.x = nx; pos.z = nz; } else if (walk(nx, pos.z)) pos.x = nx; else if (walk(pos.x, nz)) pos.z = nz;
      items.forEach(it => { const dx = pos.x - it.x, dz = pos.z - it.z, d = Math.hypot(dx, dz); if (d < 1.7 && d > 0) { pos.x = it.x + dx / d * 1.7; pos.z = it.z + dz / d * 1.7; } });
    }
    doors.forEach(d => {
      const dd = Math.hypot(pos.x - d.cx, pos.z - d.cz), want = dd < 3.6 ? 1 : dd > 4.4 ? 0 : d.want;
      if (want !== d.want) { d.want = want; if (moved) sfx(want); }
      d.open += (want - d.open) * Math.min(1, dt * 5);
      const k = d.ax === 'x' ? 'x' : 'z', c = d.ax === 'x' ? d.cx : d.cz, o = .8 + 1.4 * d.open;
      d.a.position[k] = c - o; d.b.position[k] = c + o;
    });
    if (seated && seatReady) { yaw = Math.max(-.5, Math.min(.5, yaw)); pitch = Math.max(seatPitch - .35, Math.min(seatPitch + .35, pitch)); }
    if (Math.abs(cam.fov - fovT) > .05) { cam.fov += (fovT - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    dkA += ((lampsOn ? 0 : .78) - dkA) * Math.min(1, dt * 3); if (dk) { dk.visible = dkA > .01; dk.material.opacity = dkA; }
    const inMovie = pos.z < -10.8 && Math.abs(pos.x) < 8, showSeat = !window.hofLocked && (seated || (inMovie && Math.hypot(pos.x - SEAT.x, pos.z - SEAT.z) < 2.4));
    const sst = (inMovie && !window.hofLocked ? 'L' : '') + (showSeat ? (seated ? 'U' : 'S') : '') + (seated && seatReady ? 'T' : '');
    if (sst !== seatSt) { seatSt = sst; lightBtn.style.display = sst.includes('L') ? 'block' : 'none'; seatBtn.style.display = showSeat ? 'block' : 'none'; seatBtn.textContent = seated ? '↑ BERDIRI' : '🪑 DUDUK'; seatBar.style.display = sst.includes('T') ? 'flex' : 'none'; }
    if (sring) { sring.visible = !seated; sring.material.opacity = .3 + .2 * Math.sin(s * 3); }
    leanZ += ((window.hofLocked ? 0 : -st * .018) - leanZ) * Math.min(1, dt * 6);
    cam.position.set(pos.x, eye.h + Math.sin(s * 9) * .025 * Math.min(1, len), pos.z); cam.rotation.set(pitch + (Math.random() - .5) * shk * .012, yaw + (Math.random() - .5) * shk * .012, leanZ + pullRoll); shk *= .9;
    if (dust) { dust.material.uniforms.cp.value.copy(cam.position); dust.material.uniforms.t.value = s; }
    stars.position.copy(cam.position);
    if (s > nextBurn) { burnEnd = s + 3.4; nextBurn = s + 40 + Math.random() * 35; burnSfx(); }   // sesekali pendorong menyala
    const burn = s < burnEnd ? Math.sin(Math.PI * (1 - (burnEnd - s) / 3.4)) : 0, cock = pos.z > 10.8;
    if (spaceG) {
      spaceG.rotation.y = Math.sin(s * .045) * .22; spaceG.rotation.x = Math.sin(s * .03) * .02;   // stasiun berputar pelan: planet dan nebula bergeser di jendela
      planetM.rotation.y = s * .02; moonM.position.set(44 + Math.sin(s * .08) * 12, 26 + Math.cos(s * .05) * 3, 140 + Math.cos(s * .08) * 12);
      stars.rotation.y = s * (.004 + .02 * burn); stars.rotation.x = Math.sin(s * .02) * .03;
    }
    shk = Math.max(shk, (cock ? .12 : .03) + burn * (cock ? .7 : .25));   // getaran halus mesin
    let best = null, bd = 4.5;
    items.forEach(it => { const d = Math.hypot(pos.x - it.x, pos.z - it.z); if (d < 14 && !it.req) loadTex(it); if (d < bd) { bd = d; best = it; } });
    if (best !== near) { near = best; onNear(near); }
    items.forEach((it, k) => {
      it.act += ((it === near ? 1 : 0) - it.act) * Math.min(1, dt * 6);
      const u = it.mat.uniforms; u.time.value = s; u.act.value = Math.min(1, it.act + (it === near ? .3 : 0)); u.glitch.value *= .92;
      it.hg.position.y = 1.75 + Math.sin(s * 1.4 + k) * .05; it.hg.rotation.y = Math.atan2(pos.x - it.x, pos.z - it.z);
      it.tm.material.opacity = (.45 + .55 * it.act) * (.93 + .07 * Math.sin(s * 30 + k));
      const sc = 1 + .2 * it.act; it.hg.scale.set(sc, sc, sc); it.ring.material.opacity = .35 + .5 * it.act;
    });
    if (cine) {
      cine.a += (cine.on - cine.a) * Math.min(1, dt * 3);
      cine.cs.visible = cine.cg.visible = cine.beam.visible = cine.a > .01;
      cine.cm.opacity = cine.a; cine.cg.material.opacity = cine.a * .4; cine.beam.material.opacity = cine.a * .05; vid.volume = Math.min(1, cine.a); if (amb && !muted) amb.g.gain.setTargetAtTime(.09 * (1 - .8 * cine.a), ac.currentTime, .4);
      cine.plabel.material.opacity = .85 * (1 - cine.a); cine.plabel.rotation.y = Math.atan2(pos.x - cine.PX, pos.z - cine.PZ);
      cine.pring.visible = cine.a < .5; cine.pring.material.opacity = .3 + .2 * Math.sin(s * 3) + (inFilm ? .3 : 0);
      if (!cine.on && cine.a < .02 && !vid.paused) vid.pause();
      if (curMovie >= 0 && pos.z > -9.1) stopMovie();
    }
    if (portal) {
      const o = portalSt.o; pU.t.value = s; pU.o.value = o; portal.visible = pbeam.visible = psuck.visible = o > .01;
      globe.material.color.setRGB(.22 + .78 * o, .78 - .38 * o, 1 - .15 * o);
      const vs = Math.max(0, 1 - o * 1.25);   // sphere dan papan HALL OF FAME tersedot hilang saat portal terbuka
      globe.visible = titleG.visible = vs > .01; globe.scale.setScalar(Math.max(.001, vs)); globe.position.y = .3 + 1.4 * vs; titleG.scale.setScalar(Math.max(.001, vs));
      if (o > .9 && !window.hofLocked && !pulling) {
        const dd = Math.hypot(pos.x, pos.z);
        if (dd < 5.5 && dd > .05) { const pl = (1 - dd / 5.5) * 1.1 * dt; pos.x -= pos.x / dd * pl; pos.z -= pos.z / dd * pl; }   // tarikan lembut menuju portal
        if (portalArmed && dd < 1.6) { portalArmed = false; pullIn(); } else if (!portalArmed && dd > 3.2) portalArmed = true;
      }
    }
    globe.rotation.y = s * (.4 + 1.6 * portalSt.o); globe2.rotation.y = -s * .5; titleG.rotation.y = Math.atan2(pos.x, pos.z);
    if (cine) {
      const pd = Math.hypot(pos.x - cine.PX, pos.z - cine.PZ);
      if (!inFilm && pd < 3.4 && !window.hofLocked) { inFilm = true; if (window.hofFilm) window.hofFilm.enter(true); }
      else if (inFilm && pd > 4.6) { inFilm = false; if (window.hofFilm) window.hofFilm.enter(false); }
    }
    if (pos.z > 8) drawRadar(s);
    if (moved) $('roomHint').style.opacity = 0;
    if (window.hofTick) window.hofTick(dt, s);
    if (!(window.hofFX && hofFX.render(renderer, scene, cam, floors))) renderer.render(scene, cam);
  }

  // ----- Kontrol: joystick kiri, geser layar untuk menoleh, keyboard WASD/panah -----
  const joyEl = document.querySelector('#roomUI .joy'), knob = joyEl.firstElementChild; let jid = null;
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    joy.x = dx; joy.y = dy; knob.style.transform = 'translate(' + dx * 36 + 'px,' + dy * 36 + 'px)';
  }
  joyEl.addEventListener('pointerdown', e => { jid = e.pointerId; joyEl.setPointerCapture(jid); joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === jid) joyMove(e); });
  const jend = e => { if (e.pointerId === jid) { jid = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
  joyEl.addEventListener('pointerup', jend); joyEl.addEventListener('pointercancel', jend);
  let lid = null, lx = 0, ly = 0;
  canvas.addEventListener('pointerdown', e => { if (lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(lid); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== lid) return;
    yaw -= (e.clientX - lx) * .005; pitch = Math.max(-.7, Math.min(.7, pitch - (e.clientY - ly) * .004)); lx = e.clientX; ly = e.clientY;
  });
  const lend = e => { if (e.pointerId === lid) lid = null; };
  canvas.addEventListener('pointerup', lend); canvas.addEventListener('pointercancel', lend);
  addEventListener('keydown', e => { if (running && !window.hofLocked) keys[e.key.toLowerCase()] = true; });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  $('roomClose').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); $('hofClose').click(); });

  // Layar penuh
  const fs = $('roomFull'), root = document.documentElement;
  if (!root.requestFullscreen) fs.style.display = 'none';
  fs.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { fs.textContent = document.fullscreenElement ? '⤢' : '⛶'; resize(); });

  // Mulai saat Hall of Fame terbuka, berhenti (dan hemat baterai) saat ditutup
  new MutationObserver(() => {
    const vis = hall.classList.contains('hof-visible');
    if (vis === running) return;
    running = vis;
    if (vis) {
      if (!built) build();
      ambStart(); resize(); $('roomHint').style.opacity = 1; last = performance.now(); raf = requestAnimationFrame(loop);
    } else { ambStop(); resetSeat(); if (pullTw) pullTw.kill(); pulling = false; pullRoll = 0; cancelAnimationFrame(raf); near = null; onNear(null); stopMovie(); vid.pause(); if (cine) cine.a = 0; if (inFilm) { inFilm = false; if (window.hofFilm) window.hofFilm.enter(false); } }
  }).observe(hall, { attributes: true, attributeFilter: ['class'] });
  window.hofRoom = { pos, ext, get near() { return near && near.item.title; }, get movie() { return curMovie; }, playMovie, stopMovie,
    get scene() { return scene; }, get cam() { return cam; }, get muted() { return muted; },
    look(dy, dp) { yaw += dy; pitch = Math.max(-.7, Math.min(.7, pitch + dp)); }, kick(v) { shk = Math.max(shk, v); },
    pullOut,
    collapsePortal() { portalArmed = false; if (!window.gsap) { portalSt.o = 0; return; } gsap.killTweensOf(portalSt); gsap.to(portalSt, { o: 0, duration: 2.4, ease: 'power2.in' }); shk = Math.max(shk, 1.2); },
    openPortal() { if (!window.gsap) { portalSt.o = 1; return; } gsap.killTweensOf(portalSt); gsap.to(portalSt, { o: 1, duration: 3.4, ease: 'power2.inOut' }); shk = Math.max(shk, 1.2); },
    closePortal() { if (window.gsap) gsap.killTweensOf(portalSt); portalSt.o = 0; portalArmed = true; }, get portalOpen() { return portalSt.o > .5; },
    ctx() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } } };
})();
