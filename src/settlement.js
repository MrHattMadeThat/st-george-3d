import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadData } from './data.js';
import { buildWorld } from './world.js';
import { Crowd } from './people.js';
import { makeCritters } from './critters.js';
import { basinBerth } from './landings.js';
import { timberTexture, boardGeometry, winterTrail, snowySpruces } from './settlement-detail.js';
import { GORGE_VIEW, PLACES } from './places.js';

const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const part = (time, start, end) => clamp((time - start) / (end - start), 0, 1);

export async function buildSettlement(canvas, {cover=false} = {}) {
  const data = await loadData();
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#d9ecf2', 30000, 90000);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.3, 150000);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true });
  const low = new URLSearchParams(location.search).get('q') === 'low' || innerWidth < 800;
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.5));
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 4;
  controls.maxDistance = 24000;
  scene.add(new THREE.HemisphereLight('#eef6ff', '#a59070', 1.55));
  const sun = new THREE.DirectionalLight('#fff0d6', 1.75);
  sun.position.set(-500, 800, -240);
  scene.add(sun);

  const [bx,bz] = basinBerth(data.meta.structures.wharf);
  const [fx,fz] = data.meta.falls;
  const mill = [fx+40, fz-9];
  const firstTown = PLACES.find(p => p.name === 'Site of the first St. George');
  const peninsula = data.toLocal(...firstTown.at);
  const shore = [bx-3, bz-28];
  const winter = [bx+25, bz-112];
  data.clearings = [
    {pts:[shore,[bx,bz+60]],r:20}, {pts:[mill,[mill[0]+37,mill[1]-15]],r:22},
    {pts:[winter,[winter[0]+40,winter[1]+8]],r:16},
    {pts:[[peninsula.x-32,peninsula.z],[peninsula.x+30,peninsula.z+12]],r:18}
  ];
  const world = buildWorld(data,{scene, quality:low?'low':'medium', settlement:true});
  world.trees.setFraction(low ? 0.45 : 0.8);
  world.setTide(2.8);
  const height = (x,z) => data.heightAt(x,z)*world.exag;
  const waterY = world.tide*world.exag;
  const crowd = new Crowd(5,world.toon);
  scene.add(crowd.group);
  const settlers = ['#71463c','#465c66','#736442','#495540','#634c40'].map((coat,i) =>
    crowd.add({x:0,z:0,heading:0,action:'idle',hat:'cap',beard:i%2===0,
      colors:{coat,legs:'#51483d',hat:'#493e36',skin:'#cca587',hair:'#594333'}}));
  const animals = makeCritters(scene,world.toon);
  const moose = animals.add('moose');
  const groups = {};
  for (const name of ['landing','village','survey','towns','winter','industry']) {
    groups[name] = new THREE.Group(); scene.add(groups[name]);
  }
  const wood = timberTexture(), shingles = timberTexture(true);
  const materials = new Map();
  function mesh(group, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshToonMaterial({color,gradientMap:world.toon}));
    const obj = new THREE.Mesh(geometry,materials.get(color));
    obj.position.set(x,y,z); group.add(obj); return obj;
  }
  function box(group,x,y,z,w,h,d,color, surface=wood) {
    const key=color+surface.uuid;
    if(!materials.has(key)) materials.set(key,new THREE.MeshToonMaterial({color,map:surface,gradientMap:world.toon}));
    const obj=new THREE.Mesh(boardGeometry(w,h,d),materials.get(key));
    obj.position.set(x,y,z); group.add(obj); return obj;
  }
  function cabin(group,x,z,scale=1) {
    const house = new THREE.Group(); group.add(house);
    house.position.set(x,height(x,z)-0.4,z); house.scale.setScalar(scale);
    box(house,0,1.6,0,5,3.5,7,'#956c47');
    for (const sign of [-1,1]) box(house,sign*1.4,4,0,3.3,0.32,7.8,'#766958',shingles).rotation.z=-sign*0.5;
    const gable = new THREE.Shape();
    gable.moveTo(-2.5,0); gable.lineTo(2.5,0); gable.lineTo(0,1.42); gable.closePath();
    mesh(house,new THREE.ExtrudeGeometry(gable,{depth:7,bevelEnabled:false}),'#936f50',0,3.3,-3.5);
    box(house,0.7,1.1,3.53,1.1,2,0.12,'#4f4034');
    box(house,-1.3,1.9,3.53,0.85,0.85,0.1,'#c8b78c');
    box(house,1.6,4.1,-2.1,0.8,2.4,0.9,'#817867');
  }
  cabin(groups.village,...mill,1.2);
  for (const [dx,dz] of [[16,-10],[27,5],[37,-15]]) cabin(groups.village,mill[0]+dx,mill[1]+dz,0.85);
  for (const [dx,dz] of [[-24,-4],[-12,6],[0,-3],[14,8],[24,0]]) cabin(groups.towns,peninsula.x+dx,peninsula.z+dz);
  // A shaft and paddles at the early sawmill, with boards stacked beside it.
  const wheel = new THREE.Group(); groups.village.add(wheel);
  wheel.position.set(mill[0]-3.2,height(...mill)+1.5,mill[1]);
  for(const side of [-1,1]) {
    mesh(wheel,new THREE.TorusGeometry(1.5,.12,5,24).rotateY(Math.PI/2),'#735138',side*.37,0,0);
    for(let k=0;k<4;k++) box(wheel,side*.37,0,0,.14,.17,3,'#8e6747').rotation.x=k*Math.PI/4;
  }
  mesh(wheel,new THREE.CylinderGeometry(.24,.24,2.6,10).rotateZ(Math.PI/2),'#654c35',0,0,0);
  // An upright saw in guides beside the wheel. One turn of the shaft drives one stroke.
  const carriage = new THREE.Group(); groups.village.add(carriage);
  carriage.position.set(mill[0]-5.4,height(...mill)+.55,mill[1]);
  for(const side of [-1,1]) {
    box(carriage,side*.77,1.3,0,.18,3.5,.26,'#765538');
    box(carriage,side*.55,.34,0,.21,.27,5.8,'#937651');
  }
  const log=mesh(carriage,new THREE.CylinderGeometry(.33,.4,4.8,10).rotateX(Math.PI/2),'#6d533e',0,.76,.65);
  const sash=new THREE.Group();carriage.add(sash);
  for(const sign of [-1,1]) {
    box(sash,sign*.54,0,0,.12,2.08,.14,'#a7855d');
    box(sash,0,sign,0,1.15,.13,.14,'#936f4b');
  }
  mesh(sash,new THREE.BoxGeometry(.045,1.96,.22),'#858983',0,0,0);
  for(let k=0;k<10;k++) {
    const a=k*Math.PI/5;
    box(wheel,0,1.62*Math.cos(a),1.62*Math.sin(a),1.05,0.22,0.42,'#ae8759').rotation.x=a;
  }
  for(let k=0;k<8;k++) box(groups.village,mill[0]+4,height(...mill)+0.12+k*0.19,mill[1]+3,1.7,0.18,5.3,'#c49b65');
  for(let k=0;k<9;k++) {
    const x=mill[0]+10+(k%3)*8,z=mill[1]-24+Math.floor(k/3)*8;
    box(groups.survey,x,height(x,z)+0.65,z,0.16,1.3,0.16,'#956d3e');
    box(groups.survey,x+0.23,height(x,z)+1.25,z,0.52,0.28,0.08,'#b0553c');
  }
  const ship = world.props.schooner(); groups.landing.add(ship);
  const skiff = new THREE.Group(); groups.landing.add(skiff);
  // The bow points towards shore (-z). Narrow the bow and stern and flare the sides.
  const outline = [[0,-3.2],[.77,-2.25],[1.02,-.65],[.95,1.7],[.6,2.75],[-.6,2.75],[-.95,1.7],[-1.02,-.65],[-.77,-2.25]];
  const floor = new THREE.Shape(outline.map(([x,z])=>new THREE.Vector2(x*.8,-z*.95)));
  mesh(skiff,new THREE.ShapeGeometry(floor).rotateX(-Math.PI/2),'#70563e',0,.2,0);
  for(let i=0;i<outline.length;i++) {
    const [x,z]=outline[i], [nx,nz]=outline[(i+1)%outline.length];
    const side=box(skiff,(x+nx)/2,.34,(z+nz)/2,Math.hypot(nx-x,nz-z),.62,.12,'#976e47');
    side.rotation.y=-Math.atan2(nz-z,nx-x);
  }
  for(const z of [-1.4,0,1.4]) box(skiff,0,.52,z,1.63,.1,.39,'#b18a60');
  const oars = [-1,1].map(side=>{
    const pivot=new THREE.Group(); skiff.add(pivot);pivot.position.set(side*.96,.63,0);
    box(pivot,side*.65,0,0,2.6,.08,.09,'#b1875a');
    box(pivot,side*1.77,0,0,.69,.065,.29,'#92693f');
    return pivot;
  });
  const rippleGeometry=new THREE.RingGeometry(.9,1,32).rotateX(-Math.PI/2);
  const ripples=[-1,1].map(()=>{
    const ring=new THREE.Mesh(rippleGeometry,new THREE.MeshBasicMaterial({
      color:'#e0eee5',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3
    }));
    ring.renderOrder=3; groups.landing.add(ring); return ring;
  });
  const showTracks=winterTrail(groups.winter,winter,height);
  for(let i=0;i<4;i++) box(groups.landing,shore[0]+5+i%2,height(shore[0]+5+i%2,shore[1]-7-i)+0.45,shore[1]-7-i,1.1,0.9,0.8,'#987343');
  // The episode on snowshoes takes place after provisions run short.
  const shoes = [];
  for(let i=0;i<2;i++) for(const leg of ['shinL','shinR']) {
    const geo = new THREE.TorusGeometry(0.2,0.035,5,14).rotateX(Math.PI/2).scale(0.86,1,2.45).translate(0,-0.39,0.09);
    const shoe = mesh(groups.winter,geo,'#b08a59',0,0,0);
    shoe.matrixAutoUpdate=false; shoes.push({shoe,leg,i});
  }
  // The granite-era town tree inventory leaves an open townsite here. Restore the
  // forest edge around the winter trail and keep a clear sightline to the runners.
  snowySpruces(groups.winter,winter,height,world.toon);
  const blocks = world.props.scow(); groups.industry.add(blocks);
  blocks.position.set(bx,waterY,bz);
  for(let k=0;k<3;k++) {
    const block = world.props.block(); groups.industry.add(block);
    block.position.set(bx,waterY+1.45,bz-4+k*3.5);
  }
  const durations={landing:30,return:18,survey:15,winter:19,towns:15,industry:18};
  let stage, time=0, paused=matchMedia('(prefers-reduced-motion: reduce)').matches, site='peninsula', following=true;
  const target=new THREE.Vector3(), previous=new THREE.Vector3();
  controls.addEventListener('start',()=>{following=false;});
  function pose(i,x,z,heading,action='idle',y=null) {
    Object.assign(settlers[i],{x,z,heading,action,hidden:false,y:y===null?null:()=>y});
  }
  function updateActors(dt) {
    for(const f of settlers) f.hidden=true;
    moose.hidden=stage!=='winter';
    let distance=35, offset=[0.75,0.44,0.88];
    if(stage==='landing') {
      const sail=THREE.MathUtils.smoothstep(time,0,8);
      const row=THREE.MathUtils.smoothstep(time,10,20);
      const drive=part(time,10,11)*(1-part(time,19,20));
      const stroke=Math.PI*(time+settlers[0].phase)+settlers[0].seed;
      const swell=.085*Math.sin(time*1.5);
      const surge=.17*drive*Math.sin(stroke);
      for(let i=0;i<oars.length;i++) {
        const side=i===0?-1:1;
        oars[i].rotation.y=side*(drive*.63*Math.sin(stroke)+(1-drive)*1.24);
        oars[i].rotation.z=-side*(.05+drive*(.09+.16*Math.cos(stroke)));
      }
      ship.position.set(bx,waterY+swell,bz+36*(1-sail)); ship.rotation.y=Math.PI;
      ship.userData.setSails(sail<1);
      skiff.position.set(mix(ship.position.x-4,shore[0],row),waterY+swell*(1-row),mix(ship.position.z,shore[1]+4,row)+surge);
      const cycle=(stroke/(Math.PI*2)+.25)%1;
      const catchTime=time-2*cycle;
      const catchRow=THREE.MathUtils.smoothstep(catchTime,10,20);
      ripples.forEach((ring,i)=>{
        ring.visible=catchTime>=10 && catchTime<19.5;
        ring.position.set(mix(bx-4,shore[0],catchRow)+(i?1:-1)*2.8,waterY+.12,mix(bz,shore[1]+4,catchRow));
        ring.scale.setScalar(.17+1.3*cycle);ring.material.opacity=.46*(1-cycle);
      });
      for(let i=0;i<4;i++){
        const board=part(time,6+i*.55,8+i*.55), walk=part(time,20+i,25+i);
        const x=mix(ship.position.x-1,skiff.position.x+(i===0?0:(i%2-0.5)*0.75),board);
        const z=mix(ship.position.z+1-i,skiff.position.z+[0,1.4,-1.4,-1.4][i],board);
        const tx=mix(x,shore[0]+i*1.5,walk), tz=mix(z,shore[1]-5-i,walk);
        const aboard=board===1 && walk===0;
        const deck=mix(ship.position.y+2.5,skiff.position.y+.52,board);
        const action=aboard?(i===0 && drive>0?'row':'sit'):(walk>0&&walk<1?'walk':'idle');
        pose(i,tx,tz,aboard?0:Math.PI,action,mix(deck,Math.max(waterY,height(tx,tz)),walk));
      }
      pose(4,ship.position.x+1,ship.position.z-6,0,'idle',ship.position.y+2.4);
      target.set(mix(ship.position.x,skiff.position.x,row),waterY+3,mix(ship.position.z,skiff.position.z,row));
      distance=mix(42,21,row); offset=[-.93,.55,.52];
    } else if(stage==='winter') {
      const run=THREE.MathUtils.smoothstep(time,0,16), x=winter[0]+run*34,z=winter[1]+Math.sin(run*Math.PI)*3;
      const heading=Math.atan2(34,3*Math.PI*Math.cos(run*Math.PI));
      showTracks(run*34);
      Object.assign(moose,{x:x+5,z,heading});
      for(let i=0;i<2;i++) pose(i,x-2-i*2,z+1+i*1.5,heading,run<1?'run':'idle');
      target.set(x+1.2,height(x,z)+1.6,z); distance=21;offset=[-0.2,0.32,1];
    } else {
      const atPeninsula=stage==='towns' && site==='peninsula';
      const [x,z]=atPeninsula?[peninsula.x,peninsula.z]:stage==='industry'?[bx,bz]:mill;
      target.set(x,stage==='industry'?waterY+2:height(x,z)+2,z);
      distance=atPeninsula?52:stage==='industry'?44:32;
      if(stage!=='industry') for(let i=0;i<4;i++) {
        const px=x+4+i*2.5,pz=z+7+Math.sin(time*0.28+i)*2;
        pose(i,px,pz,Math.cos(time*.28+i)>0?0:Math.PI,'walk');
      }
      if(stage==='return'){
        offset=[-.94,.53,.82];
        target.x-=3;distance=23;
      }
      wheel.rotation.x=time*1.8;
      sash.position.y=1.48+.35*Math.cos(wheel.rotation.x);
      log.position.z=.65-1.4*part(time,0,18);
    }
    if ((stage==='return' && site==='gorge') || (stage==='towns' && site==='falls')) {
      const {x,z}=GORGE_VIEW.target(data);
      target.set(x,Math.max(world.surfaceY(x,z),waterY),z);
      const tilt=THREE.MathUtils.degToRad(GORGE_VIEW.tilt), bearing=THREE.MathUtils.degToRad(GORGE_VIEW.from);
      distance=GORGE_VIEW.dist;
      offset=[Math.sin(bearing)*Math.cos(tilt),Math.sin(tilt),-Math.cos(bearing)*Math.cos(tilt)];
    }
    crowd.update(dt,time,{camera,groundY:height});
    animals.update(dt,time,{camera,groundY:height});
    if(stage==='winter') for(const {shoe,leg,i} of shoes) {
      crowd.parts[leg].getMatrixAt(i,shoe.matrix); shoe.matrixWorldNeedsUpdate=true;
    }
    return {distance,offset};
  }
  function resetCamera() {
    const {distance,offset}=updateActors(0);
    controls.target.copy(target); previous.copy(target);
    const scale=distance*Math.max(1,1.2/camera.aspect);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...offset),scale);
    controls.update(); updateActors(0); following=true;
  }
  function setStage(name) {
    stage=name; time=paused?(name==='landing'?22:5):0; site=name==='return'?'gorge':'peninsula';
    for(const [key,group] of Object.entries(groups)) group.visible=key===name || (key==='village' && ['return','survey','towns','industry'].includes(name));
    world.snow.value=name==='winter'?1:0;
    resetCamera();
  }
  function resize() {
    const {width,height:h}=canvas.getBoundingClientRect();
    renderer.setSize(Math.max(1,width),Math.max(1,h),false);
    camera.aspect=width/Math.max(1,h);
    // Compose the scene in the visible space beside (or above) the game HUD.
    const journal=document.getElementById('journal');
    const panel=journal && !journal.hidden ? journal.getBoundingClientRect() : null;
    const narrow=width<=820 && !(h<=490 && width/h>1.4);
    if(panel) journal.parentElement.style.setProperty('--journal-height',panel.height+'px');
    const dx=cover?(narrow?0:-width*.18):(!narrow && panel ? panel.width*.5 : 0);
    const dy=cover?(narrow?h*.20:0):(narrow && panel ? panel.height*.47 : 0);
    camera.setViewOffset(width,h,dx,dy,width,h);
    camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  const journal=document.getElementById('journal');
  if(journal) observer.observe(journal);
  resize(); setStage('landing');
  let drift=0;
  if(cover){
    controls.enabled=false;
    sun.color.set('#ffdfa5');
    sun.position.set(-360,220,260);
    world.sky.material.uniforms.uHorizon.value.set('#ead6bc');
    world.sky.material.uniforms.uTop.value.set('#789caf');
    scene.fog.color.set('#e3d3ba');
    scene.fog.near=350;scene.fog.far=7800;
  }
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=document.hidden?0:Math.min(0.12,(now-last)/1000); last=now;
    if(document.hidden)return;
    if(cover){
      if(!paused)drift+=dt;
      time=2+Math.sin(drift*.085)*1.4;
      updateActors(paused?0:dt);
      const narrow=camera.aspect<1;
      const angle=.99+Math.sin(drift*.047)*.13;
      const distance=narrow?Math.max(80,46/camera.aspect):68;
      controls.target.set(ship.position.x,waterY+9,ship.position.z);
      camera.position.set(ship.position.x+Math.sin(angle)*distance,waterY+19,ship.position.z+Math.cos(angle)*distance);
      controls.update();world.update(paused?0:dt);renderer.render(scene,camera);return;
    }
    if(!paused)time=Math.min(time+dt,durations[stage]);
    updateActors(paused?0:dt);
    if(following){camera.position.add(target).sub(previous);controls.target.copy(target);}
    previous.copy(target);
    controls.update();world.update(paused?0:dt);renderer.render(scene,camera);
  });
  return {
    setStage, reframe:resize, get paused(){return paused;},
    toggle(){paused=!paused;},
    replay(){time=0;paused=false;resetCamera();},
    visit(place){site=place;resetCamera();}
  };
}

