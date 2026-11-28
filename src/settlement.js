import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadData } from './data.js';
import { buildWorld } from './world.js';
import { Crowd } from './people.js';
import { makeCritters } from './critters.js';
import { basinBerth } from './landings.js';
import { PLACES } from './places.js';

const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const part = (time, start, end) => clamp((time - start) / (end - start), 0, 1);

export async function buildSettlement(canvas) {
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
  const world = buildWorld(data,{scene, quality:low?'low':'medium', exag:1, settlement:true});
  world.trees.setFraction(low ? 0.45 : 0.8);
  world.setTide(2.8);
  const height = (x,z) => data.heightAt(x,z);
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
  const materials = new Map();
  function mesh(group, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshToonMaterial({color,gradientMap:world.toon}));
    const obj = new THREE.Mesh(geometry,materials.get(color));
    obj.position.set(x,y,z); group.add(obj); return obj;
  }
  function box(group,x,y,z,w,h,d,color) {
    return mesh(group,new THREE.BoxGeometry(w,h,d),color,x,y,z);
  }
  function cabin(group,x,z,scale=1) {
    const house = new THREE.Group(); group.add(house);
    house.position.set(x,height(x,z)-0.4,z); house.scale.setScalar(scale);
    box(house,0,1.6,0,5,3.5,7,'#956c47');
    for (const sign of [-1,1]) box(house,sign*1.4,4,0,3.3,0.32,7.8,'#5b5040').rotation.z=-sign*0.5;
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
  mesh(wheel,new THREE.CylinderGeometry(1.6,1.6,0.65,16).rotateZ(Math.PI/2),'#735138',0,0,0);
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
  box(skiff,0,0.15,0,1.7,0.28,5.6,'#76563b');
  for(const side of [-1,1]) box(skiff,side*0.84,0.43,0,0.17,0.5,5.6,'#97724b');
  for(const end of [-1,1]) box(skiff,0,0.42,end*2.75,1.75,0.48,0.15,'#97724b');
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
  for(let i=0;i<42;i++) {
    const x=winter[0]-35+(i*17.37)%104, z=winter[1]-10-(i*13.13)%39;
    const y=height(x,z), h=4+(i*1.43)%5;
    mesh(groups.winter,new THREE.CylinderGeometry(0.12,0.25,h,6),'#6e5742',x,y+h/2,z);
    for(let tier=0;tier<2;tier++) {
      const radius=h*(0.29-tier*0.08), top=y+h*(0.67+tier*0.24);
      mesh(groups.winter,new THREE.ConeGeometry(radius,h*0.67,7),'#375d4d',x,top,z);
      mesh(groups.winter,new THREE.ConeGeometry(radius*0.84,h*0.56,7),'#e2ece3',x,top+h*0.08,z);
    }
  }
  const blocks = world.props.scow(); groups.industry.add(blocks);
  blocks.position.set(bx,world.tide,bz);
  for(let k=0;k<3;k++) {
    const block = world.props.block(); groups.industry.add(block);
    block.position.set(bx,world.tide+1.45,bz-4+k*3.5);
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
      const sail=part(time,0,8), row=part(time,9,19);
      ship.position.set(bx,world.tide,bz+36*(1-sail)); ship.rotation.y=Math.PI;
      ship.userData.setSails(sail<1);
      skiff.position.set(mix(ship.position.x-4,shore[0],row),world.tide,mix(ship.position.z,shore[1]+4,row));
      for(let i=0;i<4;i++){
        const board=part(time,6+i*.55,8+i*.55), walk=part(time,19+i,24+i);
        const x=mix(ship.position.x-1,skiff.position.x+(i%2-0.5)*0.68,board);
        const z=mix(ship.position.z+1-i,skiff.position.z+1.5-i,board);
        const tx=mix(x,shore[0]+i*1.5,walk), tz=mix(z,shore[1]-5-i,walk);
        const deck=mix(world.tide+2.5,world.tide+0.45,board);
        pose(i,tx,tz,Math.PI,walk>0&&walk<1?'walk':'idle',mix(deck,Math.max(world.tide,height(tx,tz)),walk));
      }
      pose(4,ship.position.x+1,ship.position.z-6,0,'idle',world.tide+2.4);
      target.set(mix(ship.position.x,skiff.position.x,row),world.tide+3,mix(ship.position.z,skiff.position.z,row));
      distance=mix(42,21,row);
    } else if(stage==='winter') {
      const run=part(time,0,16), x=winter[0]+run*34,z=winter[1]+Math.sin(run*Math.PI)*3;
      const heading=Math.atan2(34,3*Math.PI*Math.cos(run*Math.PI));
      Object.assign(moose,{x:x+5,z,heading});
      for(let i=0;i<2;i++) pose(i,x-2-i*2,z+1+i*1.5,heading,run<1?'run':'idle');
      target.set(x+1.2,height(x,z)+1.6,z); distance=21;offset=[-0.2,0.32,1];
    } else {
      const atPeninsula=stage==='towns' && site==='peninsula';
      const [x,z]=atPeninsula?[peninsula.x,peninsula.z]:stage==='industry'?[bx,bz]:mill;
      target.set(x,stage==='industry'?world.tide+2:height(x,z)+2,z);
      distance=atPeninsula?52:stage==='industry'?44:32;
      if(stage!=='industry') for(let i=0;i<4;i++) {
        const px=x+4+i*2.5,pz=z+7+Math.sin(time*0.28+i)*2;
        pose(i,px,pz,Math.cos(time*.28+i)>0?0:Math.PI,'walk');
      }
      wheel.rotation.x=time*.7;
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
    stage=name; time=paused?(name==='landing'?22:5):0; site='peninsula';
    for(const [key,group] of Object.entries(groups)) group.visible=key===name || (key==='village' && ['return','survey','towns','industry'].includes(name));
    world.snow.value=name==='winter'?1:0;
    resetCamera();
  }
  function resize() {
    const {width,height:h}=canvas.getBoundingClientRect();
    renderer.setSize(Math.max(1,width),Math.max(1,h),false);
    camera.aspect=width/Math.max(1,h);camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize(); setStage('landing');
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=document.hidden?0:Math.min(0.12,(now-last)/1000); last=now;
    if(document.hidden)return;
    if(!paused)time=Math.min(time+dt,durations[stage]);
    updateActors(paused?0:dt);
    if(following){camera.position.add(target).sub(previous);controls.target.copy(target);}
    previous.copy(target);
    controls.update();world.update(paused?0:dt);renderer.render(scene,camera);
  });
  return {
    setStage, get paused(){return paused;},
    toggle(){paused=!paused;},
    replay(){time=0;paused=false;resetCamera();},
    visit(place){site=place;resetCamera();}
  };
}

