/* HALL OF FAME 3D ENGINE — Three.js + GSAP + Parallax */
(() => {
  const hall = document.getElementById('hallOfFame');
  const canvas = document.getElementById('hof3d');
  if (!hall || !canvas || !window.THREE) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useGSAP = !!window.gsap && !reduced;
  const T = window.THREE;
  let renderer, scene, camera, frameId;
  const lookAtPoint = new T.Vector3(0, 2.4, -4);
  const pointer = {x:0,y:0};
  const baseLook = new T.Vector3(0,2.4,-4);
  const objects = [];
  const clock = new T.Clock();

  try {
    renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  } catch(err) {
    canvas.style.display='none';
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth,window.innerHeight,false);
  renderer.setClearColor(0x020611,1);

  scene = new T.Scene();
  scene.fog = new T.FogExp2(0x020611,.018);
  camera = new T.PerspectiveCamera(68,window.innerWidth/window.innerHeight,.1,180);
  camera.position.set(0,2.5,10);

  scene.add(new T.HemisphereLight(0x9edfff,0x061020,1.25));
  const lightA=new T.PointLight(0x35d9ff,2.8,65); lightA.position.set(0,7,1); scene.add(lightA);
  const lightB=new T.PointLight(0x675cff,2.2,55); lightB.position.set(-8,4,-34); scene.add(lightB);
  const lightC=new T.PointLight(0x35d9ff,2.1,55); lightC.position.set(8,4,-60); scene.add(lightC);

  const material=(color,emissive=0x000000,emissiveIntensity=.5,metalness=.35,roughness=.5,transparent=false,opacity=1)=>
    new T.MeshStandardMaterial({color,emissive,emissiveIntensity,metalness,roughness,transparent,opacity});
  const floorMat=material(0x071629,0x061b30,.8,.7,.35);
  const wallMat=material(0x08172a,0x07182b,.65,.5,.4);
  const neonCyan=material(0x4feaff,0x4feaff,2.7,.25,.22);
  const neonViolet=material(0xa99aff,0x8b72ff,2.4,.25,.22);
  const trim=material(0x173b58,0x0d4262,1.1,.65,.35);

  function box(w,h,d,x,y,z,mat) {
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z); scene.add(m); return m;
  }
  // A long architectural gallery with a reflective floor, high ceiling and structural ribs.
  box(25,.45,88,0,-.3,-34,floorMat);
  box(25,.4,88,0,8.1,-34,wallMat);
  box(.45,9,88,-12.25,4,-34,wallMat);
  box(.45,9,88,12.25,4,-34,wallMat);
  for(let x of [-9,-6,0,6,9]) box(.035,.018,86,x,-.065,-34,neonCyan);
  for(let z=1;z>=-76;z-=4) {
    box(24,.08,.12,0,7.65,z,trim);
    for(let x of [-11.6,11.6]) {
      box(.48,7.7,.5,x,3.55,z,wallMat);
      box(.72,.12,.74,x,7.45,z,neonCyan);
    }
  }
  for(let z=-2;z>=-76;z-=4) {
    for(let x of [-12.0,12.0]) {
      box(.07,5.6,2.6,x,3.55,z,trim);
      box(.09,.045,2.45,x,6.35,z,neonCyan);
    }
  }
  // Portal frames mark the two archive rooms.
  function portal(z,mat) {
    box(.16,5.6,.2,-4.4,2.8,z,mat);
    box(.16,5.6,.2,4.4,2.8,z,mat);
    box(8.9,.16,.2,0,5.55,z,mat);
    box(8.9,.12,.2,0,.08,z,mat);
    const ring=new T.Mesh(new T.TorusGeometry(2.35,.025,8,96),mat);
    ring.position.set(0,2.7,z-1.1); scene.add(ring); objects.push(ring);
  }
  portal(-14,neonCyan);
  portal(-43,neonViolet);

  // Floating glass hologram displays, grouped in both rooms.
  function holo(x,z,index,mat) {
    const group=new T.Group();
    const w=1.8,h=2.65;
    const glass=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({color:index%2?0x51dfff:0x9b8cff,transparent:true,opacity:.105,side:T.DoubleSide}));
    group.add(glass);
    const edges=new T.EdgesGeometry(new T.BoxGeometry(w,h,.06));
    const outline=new T.LineSegments(edges,new T.LineBasicMaterial({color:index%2?0x69eaff:0xb2a5ff,transparent:true,opacity:.9}));
    group.add(outline);
    const pedestal=new T.Mesh(new T.CylinderGeometry(.48,.7,.12,32),
      material(0x102b43,0x1d9fce,1.3,.7,.25));
    pedestal.position.y=-1.48; group.add(pedestal);
    const beam=new T.Mesh(new T.CylinderGeometry(.018,.018,1.25,8),
      new T.MeshBasicMaterial({color:index%2?0x65eaff:0xa99aff,transparent:true,opacity:.55}));
    beam.position.y=-.82; group.add(beam);
    group.position.set(x,2.7,z);
    scene.add(group); objects.push(group);
  }
  for(let i=0;i<5;i++) holo(-6+i*3,-20,i,neonCyan);
  for(let i=0;i<5;i++) holo(-6+i*3,-49,i,neonViolet);

  // Animated geometric artifacts at the center of each chamber.
  const coreA=new T.Mesh(new T.IcosahedronGeometry(1.15,1),
    new T.MeshBasicMaterial({color:0x5feaff,wireframe:true,transparent:true,opacity:.62}));
  coreA.position.set(0,2.6,-24); scene.add(coreA);
  const coreB=new T.Mesh(new T.OctahedronGeometry(1.35,1),
    new T.MeshBasicMaterial({color:0xa99aff,wireframe:true,transparent:true,opacity:.62}));
  coreB.position.set(0,2.6,-53); scene.add(coreB);

  // Ambient floating dust.
  const dustData=[];
  for(let i=0;i<1000;i++) dustData.push((Math.random()-.5)*23,Math.random()*7.2,-Math.random()*82);
  const dustGeo=new T.BufferGeometry();
  dustGeo.setAttribute('position',new T.Float32BufferAttribute(dustData,3));
  const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0x9deaff,size:.035,transparent:true,opacity:.65}));
  scene.add(dust);

  function resize(){
    const w=window.innerWidth,h=window.innerHeight;
    camera.aspect=w/h; camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  window.addEventListener('resize',resize,{passive:true});

  // Parallax is intentionally subtle on phones and richer with a mouse.
  hall.addEventListener('pointermove',e=>{
    pointer.x=(e.clientX/window.innerWidth-.5);
    pointer.y=(e.clientY/window.innerHeight-.5);
    hall.style.setProperty('--parallax-x',(pointer.x*12).toFixed(2)+'px');
    hall.style.setProperty('--parallax-y',(pointer.y*9).toFixed(2)+'px');
  },{passive:true});
  hall.addEventListener('pointerleave',()=>{
    pointer.x=0; pointer.y=0;
    hall.style.setProperty('--parallax-x','0px');
    hall.style.setProperty('--parallax-y','0px');
  });

  const destinations={
    home:{pos:{x:0,y:2.5,z:10},look:{x:0,y:2.4,z:-4}},
    music:{pos:{x:0,y:2.45,z:-22},look:{x:0,y:2.5,z:-31}},
    games:{pos:{x:0,y:2.45,z:-51},look:{x:0,y:2.5,z:-60}}
  };
  let activeRoom='home';
  function travel(room){
    activeRoom=room in destinations?room:'home';
    const d=destinations[activeRoom];
    if(useGSAP){
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(lookAtPoint);
      gsap.to(camera.position,{...d.pos,duration:1.9,ease:'power3.inOut'});
      gsap.to(lookAtPoint,{...d.look,duration:1.9,ease:'power3.inOut'});
    } else {
      camera.position.set(d.pos.x,d.pos.y,d.pos.z);
      lookAtPoint.set(d.look.x,d.look.y,d.look.z);
    }
  }
  window.hof3DTravel=travel;

  function render(){
    frameId=requestAnimationFrame(render);
    if(!hall.classList.contains('hof-visible')) return;
    const t=clock.getElapsedTime();
    coreA.rotation.set(t*.17,t*.29,t*.12);
    coreB.rotation.set(t*.13,-t*.24,t*.16);
    objects.forEach((o,i)=>{
      if(o.geometry && o.geometry.type==='TorusGeometry') o.rotation.z=t*(i%2?.12:-.1);
      else {
        o.position.y=2.7+Math.sin(t*1.05+i*.72)*.11;
        o.rotation.y=Math.sin(t*.45+i)*.055;
      }
    });
    dust.rotation.y=t*.004;
    const parallaxStrength=window.innerWidth<700?.14:.28;
    const desiredX=pointer.x*parallaxStrength;
    const desiredY=pointer.y*parallaxStrength*.55;
    camera.position.x += (destinations[activeRoom].pos.x+desiredX-camera.position.x)*.035;
    camera.position.y += (destinations[activeRoom].pos.y+desiredY-camera.position.y)*.035;
    const look=new T.Vector3(
      lookAtPoint.x+pointer.x*.55,
      lookAtPoint.y-pointer.y*.32,
      lookAtPoint.z
    );
    camera.lookAt(look);
    renderer.render(scene,camera);
  }
  render();

  // Wire room travel in capture phase so it remains synchronized with existing navigation.
  hall.querySelectorAll('[data-room]').forEach(btn=>{
    btn.addEventListener('click',()=>travel(btn.dataset.room),true);
  });
  hall.querySelectorAll('[data-back]').forEach(btn=>{
    btn.addEventListener('click',()=>travel(btn.dataset.back==='room'?activeRoom:'home'),true);
  });

  // GSAP cinematic reveal, staggered cards, and layered parallax.
  if(useGSAP){
    const parallaxNodes=[...hall.querySelectorAll('.hof-title,.hof-subtitle,.hof-room-grid,.hof-room,.hof-panel')];
    hall.addEventListener('pointermove',e=>{
      const px=(e.clientX/window.innerWidth-.5);
      const py=(e.clientY/window.innerHeight-.5);
      gsap.to(parallaxNodes,{
        x:i=>px*(i%3+1)*3.2,
        y:i=>py*(i%2+1)*2.4,
        rotateY:i=>px*(i%2?1:-1)*2,
        rotateX:i=>-py*1.4,
        duration:.65,ease:'power2.out',overwrite:'auto'
      });
    },{passive:true});
    hall.addEventListener('pointerleave',()=>{
      gsap.to(parallaxNodes,{x:0,y:0,rotateX:0,rotateY:0,duration:.9,ease:'power3.out',overwrite:'auto'});
    });
    const observer=new MutationObserver(()=>{
      const active=hall.querySelector('.hof-screen.active');
      if(!active)return;
      const cards=active.querySelectorAll('.hof-card');
      const panel=active.querySelector('.hof-panel');
      const heads=active.querySelectorAll('.hof-eyebrow,.hof-title,.hof-subtitle,.hof-room-head,.hof-room-caption,.hof-hint');
      if(cards.length) gsap.fromTo(cards,
        {autoAlpha:0,y:32,z:-80,rotateX:-10,scale:.9},
        {autoAlpha:1,y:0,z:0,rotateX:0,scale:1,duration:.8,stagger:.065,ease:'power3.out',clearProps:'transform'});
      if(panel) gsap.fromTo(panel,{autoAlpha:0,y:38,scale:.93,rotateX:7},
        {autoAlpha:1,y:0,scale:1,rotateX:0,duration:.72,ease:'power3.out'});
      if(heads.length) gsap.fromTo(heads,{autoAlpha:0,y:16},
        {autoAlpha:1,y:0,duration:.58,stagger:.06,ease:'power2.out'});
    });
    observer.observe(hall,{subtree:true,attributes:true,attributeFilter:['class']});

    const originalOpen=window.openBirthdayHallOfFame;
    if(typeof originalOpen==='function'){
      window.openBirthdayHallOfFame=function(){
        originalOpen();
        travel('home');
        gsap.fromTo(hall,{autoAlpha:0,filter:'blur(10px)'},{autoAlpha:1,filter:'blur(0px)',duration:1.05,ease:'power3.out'});
      };
    }
  } else {
    const originalOpen=window.openBirthdayHallOfFame;
    if(typeof originalOpen==='function') window.openBirthdayHallOfFame=function(){originalOpen();travel('home');};
  }

  // Escape key returns to the previous level.
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!hall.classList.contains('hof-visible'))return;
    const active=hall.querySelector('.hof-screen.active');
    if(active?.id==='hofDetail') hall.querySelector('#hofDetail [data-back]')?.click();
    else if(active?.id!=='hofHome') hall.querySelector('#'+(active?.id||'')+' [data-back]')?.click();
  });
})();
