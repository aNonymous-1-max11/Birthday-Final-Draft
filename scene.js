// Terbang menembus portal saat di-scroll
  if (window.THREE) {
    const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('langit'), antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060814);
    scene.fog = new THREE.Fog(0x060814, 8, 45);
    const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 200);

    const titik = [];
    for (let i = 0; i < 3000; i++) titik.push((Math.random()-.5)*60, (Math.random()-.5)*60, 10 - Math.random()*130);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe6ff, size: .12 })));

    const portal = [];
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(new THREE.TorusGeometry(5, .06, 8, i % 2 ? 6 : 80),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xb9a5ff : 0x8fd8ff }));
      p.position.z = -i * 9;
      portal.push(p); scene.add(p);
    }
    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(7, 3),
      new THREE.MeshBasicMaterial({ color: 0x8fd8ff, wireframe: true, transparent: true, opacity: .35 }));
    planet.position.z = -125;
    scene.add(planet);

    function ukuran() {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    }
    addEventListener('resize', ukuran); ukuran();

    let z = 10;
    (function gerak() {
      const maju = scrollY / Math.max(1, document.body.scrollHeight - innerHeight);
      z += (10 - maju * 110 - z) * .08;
      camera.position.z = z;
      portal.forEach((p, i) => p.rotation.z += i % 2 ? .003 : -.002);
      planet.rotation.y += .002;
      if (!document.getElementById('hallOfFame')?.classList.contains('hof-visible')) renderer.render(scene, camera);
      requestAnimationFrame(gerak);
    })();
  }

  // Foto datang dari kejauhan, lalu lewat
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('section.babak figure').forEach(function (foto) {
      gsap.timeline({ scrollTrigger: { trigger: foto.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
        .fromTo(foto, { scale: .2, autoAlpha: 0, rotationY: 40 }, { scale: 1, autoAlpha: 1, rotationY: 0 })
        .to(foto, { scale: 1.6, autoAlpha: 0 }, '+=0.2');
    });
  }
