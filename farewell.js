// Halaman perpisahan setelah keluar dari Hall of Fame: nebula (shader), planet, stasiun, bintang berlapis dengan parallax (mouse / gyro).
(() => {
  const G = window.gsap;
  const css = document.createElement('style');
  css.textContent = `
#farewell{position:fixed;inset:0;z-index:5000;display:none;opacity:0;overflow:hidden;background:#02040a;color:#eaf6ff;font-family:"Space Grotesk",system-ui,sans-serif;user-select:none;-webkit-user-select:none}
#farewell .fw-neb{position:absolute;inset:-4%;width:108%;height:108%}
#farewell .fw-l{position:absolute;inset:-6%;will-change:transform;pointer-events:none}
#farewell .fw-st{position:absolute;left:0;top:0;width:1px;height:1px;border-radius:50%;background:transparent}
#farewell .fw-planet{position:absolute;right:-6%;bottom:-34%;width:min(78vh,560px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 28% 30%,#8fdcff 0%,#2f78bd 30%,#0b2a58 58%,#01040c 100%);box-shadow:inset -46px -36px 90px #000d,0 0 110px #5ab7ff40,0 0 30px #9fe0ff30}
#farewell .fw-planet::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 24% 26%,#ffffff40,transparent 38%)}
#farewell svg.fw-sta{position:absolute;left:4%;top:16%;width:min(54vw,620px);height:auto;filter:drop-shadow(0 0 18px #5ab7ff30)}
#farewell .fw-bk{position:absolute;border-radius:50%;background:radial-gradient(circle,#9fd8ff55,transparent 70%);filter:blur(2px)}
#farewell .fw-text{position:absolute;left:0;right:0;bottom:max(18%,64px);text-align:center;padding:0 24px;pointer-events:none}
#farewell .fw-a{margin:0;font-size:clamp(1.1rem,3.6vw,2.2rem);letter-spacing:.32em;text-transform:uppercase;font-weight:500;text-shadow:0 0 24px #5ab7ff88}
#farewell .fw-a span{display:inline-block;white-space:pre}
#farewell .fw-b{margin:.9em 0 0;font-size:clamp(.9rem,2.2vw,1.35rem);letter-spacing:.14em;color:#ffc58a;font-style:italic;text-shadow:0 0 18px #ff9a4455}
#farewell .fw-btn{position:absolute;left:50%;bottom:max(5%,22px);transform:translateX(-50%);padding:11px 26px;border:1px solid #ffffff40;border-radius:999px;background:#ffffff12;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-size:.8rem;letter-spacing:.2em;cursor:pointer;opacity:0;white-space:nowrap}
#farewell .fw-shoot{position:absolute;height:2px;width:120px;background:linear-gradient(90deg,transparent,#fff);opacity:0;transform-origin:100% 50%}
#farewell::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 45%,#000a 100%)}`;
  document.head.appendChild(css);

  let root, gl, prog, uR, uT, uP, raf = 0, built = false, shown = false, tx = 0, ty = 0, cx = 0, cy = 0, t0 = 0, layers = [], tl, shootT, pad = null;

  const FRAG = `precision highp float; uniform vec2 R, P; uniform float T;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * n(p); p = p * 2.02 + vec2(1.7, 9.2); a *= .5; } return v; }
    void main(){
      vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y, p = uv * 1.5 + P * .10;
      vec2 q = vec2(fbm(p + T * .02), fbm(p + vec2(5.2, 1.3) - T * .015));
      float f = fbm(p + 2.5 * q + T * .01);
      vec3 col = mix(vec3(.015, .02, .06), vec3(.08, .15, .42), smoothstep(.2, .85, f));
      col = mix(col, vec3(.52, .2, .6), smoothstep(.5, .95, fbm(p * 1.3 + q * 3.)) * .55);
      col += vec3(1., .5, .22) * pow(smoothstep(.55, 1., f * q.x * 1.7), 3.) * .45;
      col *= 1. - .5 * dot(uv, uv);
      gl_FragColor = vec4(col, 1.); }`;

  function stars(n, c, spread) {
    let s = ''; for (let i = 0; i < n; i++) s += (i ? ',' : '') + (Math.random() * 100).toFixed(2) + 'vw ' + (Math.random() * 100).toFixed(2) + 'vh 0 ' + (Math.random() * spread).toFixed(1) + 'px ' + c;
    return s;
  }
  function build() {
    built = true;
    root = document.createElement('div'); root.id = 'farewell'; root.setAttribute('data-lenis-prevent', '');
    root.innerHTML = '<canvas class="fw-neb"></canvas><div class="fw-l" data-d="8"><div class="fw-st"></div></div><div class="fw-l" data-d="16"><div class="fw-st"></div></div><div class="fw-l" data-d="30"><div class="fw-st"></div></div>' +
      '<div class="fw-l" data-d="22"><div class="fw-planet"></div></div>' +
      '<div class="fw-l" data-d="46"><svg class="fw-sta" viewBox="0 0 600 300" fill="none"><defs><linearGradient id="fwr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fe0ff"/><stop offset="1" stop-color="#ff9a44"/></linearGradient></defs>' +
        '<g stroke="url(#fwr)" stroke-width="1.6" fill="#070c18"><rect x="70" y="140" width="460" height="14" rx="3"/><rect x="250" y="110" width="100" height="74" rx="14"/><rect x="204" y="128" width="44" height="38" rx="6"/><rect x="352" y="128" width="44" height="38" rx="6"/>' +
        '<ellipse cx="300" cy="147" rx="170" ry="52" stroke-opacity=".55" fill="none"/><rect x="40" y="40" width="96" height="62" rx="2"/><rect x="40" y="198" width="96" height="62" rx="2"/><rect x="464" y="40" width="96" height="62" rx="2"/><rect x="464" y="198" width="96" height="62" rx="2"/>' +
        '<path d="M88 40v62M64 40v62M112 40v62M88 198v62M64 198v62M112 198v62M512 40v62M488 40v62M536 40v62M512 198v62M488 198v62M536 198v62" stroke-opacity=".5"/><path d="M300 110V70M300 70l-16-22M300 70l16-22" stroke-width="1.2"/></g>' +
        '<circle cx="262" cy="147" r="3" fill="#ffb15c"/><circle cx="338" cy="147" r="3" fill="#9fe0ff"/></svg></div>' +
      '<div class="fw-l" data-d="70"></div>' +
      '<div class="fw-shoot"></div><div class="fw-text"><p class="fw-a" aria-label="thank you for this journey,"></p><p class="fw-b">see you in next expedition</p></div><div class="fw-btn" role="button">↩ KEMBALI</div>';
    document.body.appendChild(root);
    layers = [...root.querySelectorAll('.fw-l')];
    [[70, '#ffffffaa', 0], [38, '#cfe6ffcc', 1], [16, '#fff', 2]].forEach(([n, c, i]) => { layers[i].firstElementChild.style.boxShadow = stars(n, c, i + 1.5); layers[i].firstElementChild.style.width = layers[i].firstElementChild.style.height = (i + 1) + 'px'; });
    // bokeh di lapisan paling depan
    for (let i = 0; i < 7; i++) { const b = document.createElement('div'); b.className = 'fw-bk'; const s = 20 + Math.random() * 60; b.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%;opacity:' + (.15 + Math.random() * .25); layers[5].appendChild(b); }
    // teks dipecah per huruf untuk animasi masuk
    const a = root.querySelector('.fw-a'); 'thank you for this journey,'.split('').forEach(ch => { const s = document.createElement('span'); s.textContent = ch; a.appendChild(s); });
    // shader nebula
    const cv = root.querySelector('.fw-neb'); gl = cv.getContext('webgl');
    if (gl) {
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); gl.useProgram(prog);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uR = gl.getUniformLocation(prog, 'R'); uT = gl.getUniformLocation(prog, 'T'); uP = gl.getUniformLocation(prog, 'P');
    } else cv.style.background = 'radial-gradient(ellipse at 60% 60%,#16305a,#02040a 70%)';
    root.querySelector('.fw-btn').addEventListener('click', hide);
    addEventListener('keydown', e => { if (shown && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); hide(); } }, true);
    addEventListener('pointermove', e => { if (shown) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
    addEventListener('deviceorientation', e => {   // gyro: sudah memperhitungkan orientasi layar (landscape)
      if (!shown || e.gamma == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0, cl = v => Math.max(-1, Math.min(1, v / 25));
      if (ang === 90) { tx = cl(e.beta - 45); ty = cl(-e.gamma); } else if (ang === 270 || ang === -90) { tx = cl(-(e.beta - 45)); ty = cl(e.gamma); } else { tx = cl(e.gamma); ty = cl(e.beta - 45); }
    });
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    cx += (tx - cx) * .06; cy += (ty - cy) * .06;
    layers.forEach(l => { const d = +l.dataset.d || 0; l.style.transform = 'translate3d(' + (-cx * d).toFixed(2) + 'px,' + (-cy * d * .6).toFixed(2) + 'px,0)'; });
    if (gl) {
      const w = Math.max(2, innerWidth >> 1), h = Math.max(2, innerHeight >> 1), cv = gl.canvas;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(uR, w, h); gl.uniform1f(uT, (t - t0) / 1000); gl.uniform2f(uP, cx, -cy); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  function chord() {   // pad lembut penutup (4 nada, atak lambat)
    try {
      const A = new (window.AudioContext || window.webkitAudioContext)(), now = A.currentTime, m = A.createGain(); m.gain.value = .0001; m.connect(A.destination);
      m.gain.exponentialRampToValueAtTime(.16, now + 3); m.gain.setTargetAtTime(.0001, now + 7, 1.2);
      [110, 164.8, 220, 277.2].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = (i - 1.5) * 4; g.gain.value = .25 / (1 + i * .4); o.connect(g); g.connect(m); o.start(now); o.stop(now + 11); });
      pad = { A, m };
    } catch (e) {}
  }
  function shoot() {
    const el = root.querySelector('.fw-shoot'); if (!el || !shown) return;
    G.fromTo(el, { x: innerWidth * (.3 + Math.random() * .6), y: innerHeight * Math.random() * .4, rotation: 28, opacity: 0 }, { x: '-=420', y: '+=230', opacity: 1, duration: .9, ease: 'power2.in', onComplete: () => G.set(el, { opacity: 0 }) });
    shootT = setTimeout(shoot, 3500 + Math.random() * 4500);
  }
  function show() {
    if (shown) return; if (!built) build(); shown = true; tx = ty = cx = cy = 0; t0 = performance.now();
    document.body.style.overflow = 'hidden'; root.style.display = 'block';
    const a = root.querySelectorAll('.fw-a span'), pl = root.querySelector('.fw-planet'), sta = root.querySelector('.fw-sta'), b = root.querySelector('.fw-b'), btn = root.querySelector('.fw-btn');
    if (tl) tl.kill();
    G.set([pl, sta], { opacity: 0 }); G.set(a, { opacity: 0, y: 24, filter: 'blur(8px)' }); G.set(b, { opacity: 0, letterSpacing: '.4em' }); G.set(btn, { opacity: 0 });
    tl = G.timeline();
    tl.to(root, { opacity: 1, duration: 1.2, ease: 'power2.out' })
      .fromTo(pl, { y: 120, scale: .92 }, { y: 0, scale: 1, opacity: 1, duration: 3, ease: 'power3.out' }, .3)
      .fromTo(sta, { x: -160, y: 30, rotation: -4 }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 3.4, ease: 'power3.out' }, .5)
      .to(a, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out', stagger: .045 }, 1.6)
      .to(b, { opacity: 1, letterSpacing: '.14em', duration: 2, ease: 'power2.out' }, 3.4)
      .to(btn, { opacity: .9, duration: 1.2 }, 5.2);
    G.to(sta, { y: '-=10', rotation: 1.2, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 3.6 });
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); setTimeout(shoot, 2500); chord();
  }
  function hide() {
    if (!shown) return; shown = false; clearTimeout(shootT);
    if (pad) { try { pad.m.gain.cancelScheduledValues(0); pad.m.gain.setTargetAtTime(.0001, pad.A.currentTime, .3); } catch (e) {} pad = null; }
    G.to(root, { opacity: 0, duration: .8, ease: 'power2.in', onComplete: () => { root.style.display = 'none'; cancelAnimationFrame(raf); G.killTweensOf(root.querySelector('.fw-sta')); document.body.style.overflow = ''; } });
  }
  window.hofFarewell = { show, hide };
})();
