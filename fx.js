// Efek visual ala game AAA, mandiri (tanpa library tambahan):
// refleksi lantai planar (kesan ray tracing ringan), bloom, tone mapping ACES, color grading, chromatic aberration, vignette, film grain.
(() => {
  const T = window.THREE; if (!T) return;
  const FX = window.hofFX = {};
  const refl = { tex: { value: null }, res: { value: new T.Vector2(1, 1) }, camP: { value: new T.Vector3() }, k: { value: 1 } };

  // Lantai: sisipkan sampling refleksi (layar-ruang) + fresnel ke MeshBasicMaterial
  FX.patchFloor = mat => {
    mat.onBeforeCompile = sh => {
      const key = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
      if (!sh.fragmentShader.includes(key) || !sh.vertexShader.includes('#include <begin_vertex>')) return;
      sh.uniforms.tRefl = refl.tex; sh.uniforms.res = refl.res; sh.uniforms.camP = refl.camP; sh.uniforms.rk = refl.k;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform sampler2D tRefl; uniform vec2 res; uniform vec3 camP; uniform float rk; varying vec3 vWP;\n' + sh.fragmentShader.replace(key, `
        vec2 ru = gl_FragCoord.xy / res; ru.y = 1.0 - ru.y;
        vec3 rc = texture2D(tRefl, ru).rgb * .4 + (texture2D(tRefl, ru + vec2(.004, 0.)).rgb + texture2D(tRefl, ru - vec2(.004, 0.)).rgb + texture2D(tRefl, ru + vec2(0., .006)).rgb + texture2D(tRefl, ru - vec2(0., .006)).rgb) * .15;
        vec3 vd = normalize(camP - vWP); float fr = (.14 + .6 * pow(1. - vd.y, 3.)) * rk;
        float tile = smoothstep(.7, .78, dot(diffuseColor.rgb, vec3(.333)));
        outgoingLight = mix(outgoingLight, rc, clamp(fr * tile, 0., .75));
        ` + key);
    };
  };

  const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mk = (frag, uni) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: frag, uniforms: uni, depthTest: false, depthWrite: false });
  let renderer, rtMain, rtRefl, rtA, rtB, quad, qs, qc, mExt, mBlur, mComp, rc, W = 0, H = 0, ready = false, bad = false, lite = false, slow = 0, t0 = performance.now();
  const v2 = new T.Vector2();

  function init(r) {
    renderer = r;
    qs = new T.Scene(); qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    rc = new T.PerspectiveCamera(); rc.rotation.order = 'YXZ';
    mExt = mk(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){
      vec3 c = (texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px * vec2(1., 1.)).rgb) * .25;
      float l = dot(c, vec3(.299, .587, .114)); float k = smoothstep(.88, .98, l); gl_FragColor = vec4(c * k, 1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    mBlur = mk(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){
      vec3 c = texture2D(t, vUv).rgb * .227;
      c += (texture2D(t, vUv + d * 1.38).rgb + texture2D(t, vUv - d * 1.38).rgb) * .316;
      c += (texture2D(t, vUv + d * 3.23).rgb + texture2D(t, vUv - d * 3.23).rgb) * .070;
      c += (texture2D(t, vUv + d * 5.).rgb + texture2D(t, vUv - d * 5.).rgb) * .020;
      gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, d: { value: new T.Vector2() } });
    mComp = mk(`uniform sampler2D tS, tB; uniform float time; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 c = vUv - .5; float r2 = dot(c, c);
        vec2 o = c * r2 * .028;                                                   // chromatic aberration (makin kuat di tepi layar)
        vec3 col = vec3(texture2D(tS, vUv + o).r, texture2D(tS, vUv).g, texture2D(tS, vUv - o).b);
        col += texture2D(tB, vUv).rgb * .75;                                      // bloom
        col = aces(col * .96);                                                    // tone mapping filmis
        float l = dot(col, vec3(.299, .587, .114));
        col = mix(col * vec3(.90, 1.0, 1.10), col * vec3(1.06, 1.0, .92), smoothstep(.25, .85, l));  // grading: bayangan teal, sorotan hangat
        col = mix(vec3(l), col, 1.12);                                            // sedikit tambah saturasi
        col *= 1. - smoothstep(.12, .62, r2) * .55;                               // vignette
        col += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .035;           // film grain
        gl_FragColor = vec4(col, 1.); }`, { tS: { value: null }, tB: { value: null }, time: { value: 0 } });
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), mComp); qs.add(quad);
    ready = true;
  }
  function size(w, h) {
    W = w; H = h;
    const o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBFormat, depthBuffer: true };
    [rtMain, rtRefl, rtA, rtB].forEach(t => t && t.dispose());
    const ms = renderer.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget;
    rtMain = ms ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); if (ms) rtMain.samples = 4;
    rtRefl = new T.WebGLRenderTarget(w >> 1, h >> 1, o);
    const q = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBFormat, depthBuffer: false };
    rtA = new T.WebGLRenderTarget(w >> 2, h >> 2, q); rtB = new T.WebGLRenderTarget(w >> 2, h >> 2, q);
    refl.res.value.set(w, h); refl.tex.value = rtRefl.texture;
    mComp.uniforms.tS.value = rtMain.texture; mComp.uniforms.tB.value = rtA.texture;
  }
  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, qc); }

  // true = frame sudah digambar; false = pakai render biasa
  FX.render = (r, scene, cam, floors) => {
    if (bad) return false;
    try {
      if (!ready) init(r);
      r.getDrawingBufferSize(v2); if (v2.x !== W || v2.y !== H) size(v2.x, v2.y);
      const t = performance.now(), dt = (t - (FX._l || t)) / 1000; FX._l = t;
      if (!lite && dt > .036) { if (++slow > 90) { lite = true; refl.k.value = 0; } } else if (dt < .03) slow = Math.max(0, slow - 1);   // HP lemot: matikan refleksi otomatis
      if (!lite) {
        const sk = FX.skipRefl || [], vv = sk.map(o => o.visible); sk.forEach(o => o.visible = false);
        floors.forEach(f => f.visible = false);
        rc.fov = cam.fov; rc.aspect = cam.aspect; rc.near = cam.near; rc.far = cam.far; rc.updateProjectionMatrix();
        rc.position.set(cam.position.x, -cam.position.y, cam.position.z); rc.rotation.set(-cam.rotation.x, cam.rotation.y, 0);
        r.setRenderTarget(rtRefl); r.render(scene, rc);
        floors.forEach(f => f.visible = true);
        sk.forEach((o, i) => o.visible = vv[i]);
      }
      refl.camP.value.copy(cam.position);
      r.setRenderTarget(rtMain); r.render(scene, cam);
      mExt.uniforms.t.value = rtMain.texture; mExt.uniforms.px.value.set(1 / W, 1 / H); pass(mExt, rtA);
      mBlur.uniforms.t.value = rtA.texture; mBlur.uniforms.d.value.set(2 / W * 2, 0); pass(mBlur, rtB);
      mBlur.uniforms.t.value = rtB.texture; mBlur.uniforms.d.value.set(0, 2 / H * 2); pass(mBlur, rtA);
      mComp.uniforms.time.value = (t - t0) / 1000; pass(mComp, null);
      return true;
    } catch (e) { bad = true; refl.k.value = 0; r.setRenderTarget(null); return false; }
  };
})();
