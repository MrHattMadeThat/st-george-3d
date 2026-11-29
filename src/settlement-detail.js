import * as THREE from 'three';

// A seamless 2 m timber tile. Use the face dimensions for the UVs so a crate
// and a seven-metre cabin wall show boards of the same width.
export function timberTexture(shingles = false) {
  const canvas = document.createElement('canvas');
  const size = 256, course = shingles ? 32 : 24;
  canvas.width = size;
  canvas.height = shingles ? size : course * 10;
  const ctx = canvas.getContext('2d');
  let seed = shingles ? 7 : 19;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  for (let y = 0, row = 0; y < canvas.height; y += course, row++) {
    const width = shingles ? 32 : size;
    const shift = shingles && row % 2 ? width / 2 : 0;
    for (let x = -shift; x < size; x += width) {
      const grey = Math.floor(194 + random() * 48);
      ctx.fillStyle = `rgb(${grey} ${grey} ${grey})`;
      ctx.fillRect(x,y,width,course);
      ctx.strokeStyle = 'rgba(50,42,32,.21)';
      for(let i=0;i<(shingles?5:20);i++) {
        const u=random()*width, v=random()*course;
        ctx.beginPath(); ctx.moveTo(x+u,y+v);
        if(shingles) ctx.lineTo(x+u+.8,y+Math.min(course,v+14));
        else ctx.bezierCurveTo(x+u+5,y+v-1,x+u+14,y+v-1,x+Math.min(width,u+30),y+v);
        ctx.stroke();
      }
      if (!shingles) {
        const knot = x+20+random()*(width-40);
        ctx.beginPath(); ctx.ellipse(knot,y+course*.55,6,1.6,0,0,Math.PI*2); ctx.stroke();
      } else { ctx.fillStyle='#797875'; ctx.fillRect(x,y,1,course); }
    }
    ctx.fillStyle='rgba(45,37,28,.52)';ctx.fillRect(0,y+course-2,size,2);
    ctx.fillStyle='rgba(255,253,231,.4)';ctx.fillRect(0,y,size,1);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

export function boardGeometry(w,h,d) {
  const geometry=new THREE.BoxGeometry(w,h,d);
  const uv=geometry.attributes.uv;
  const sizes=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let face=0;face<6;face++) for(let corner=0;corner<4;corner++) {
    const i=face*4+corner;
    uv.setXY(i,uv.getX(i)*sizes[face][0]/2,uv.getY(i)*sizes[face][1]/2);
  }
  return geometry;
}

// Reveal the trail in travel order. Rebuilding the count from distance also
// restores the right tracks when replaying or opening a still scene.
export function winterTrail(group, winter, height) {
  const marks=[];
  for(let d=0;d<=34;d+=0.72) {
    const step=Math.round(d/.72);
    const z=winter[1]+3*Math.sin(Math.PI*d/34);
    const angle=Math.atan2(34,3*Math.PI*Math.cos(Math.PI*d/34));
    for(let i=0;i<3;i++) {
      const hoof=i===2;
      const x=winter[0]+d+(hoof?5:-2-i*2);
      const lateral=step%2?0.21:-0.21;
      const pz=z+(hoof?0:1+i*1.5)+lateral;
      const y=height(x,pz);
      const normal=new THREE.Vector3(height(x-.2,pz)-height(x+.2,pz),.4,height(x,pz-.2)-height(x,pz+.2)).normalize();
      const mark=new THREE.Object3D();
      mark.position.set(x,y+.024,pz);
      mark.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
      mark.rotateY(angle);
      mark.scale.set(hoof?.16:.26,1,hoof?.25:.76);
      mark.updateMatrix(); marks.push({d,matrix:mark.matrix});
    }
  }
  const geometry=new THREE.CircleGeometry(.5,14).rotateX(-Math.PI/2);
  const material=new THREE.MeshBasicMaterial({color:'#8a9fa7',transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const trail=new THREE.InstancedMesh(geometry,material,marks.length);
  marks.forEach((m,i)=>trail.setMatrixAt(i,m.matrix));
  trail.computeBoundingSphere(); trail.count=0; group.add(trail);
  return distance => { trail.count=3*THREE.MathUtils.clamp(Math.ceil((distance-.45)/.72),0,marks.length/3); };
}

// Snow rests on the upper faces of overlapping boughs. Build the whole stand
// into one mesh so the individual branch tips cost no extra draw calls.
export function snowySpruces(group, origin, height, toon) {
  const positions=[], colors=[];
  const needle=new THREE.Color('#385749'), shade=new THREE.Color('#2f493b');
  const snow=new THREE.Color('#d8e4df'), bark=new THREE.Color('#65523e');
  function tri(a,b,c,color) {
    positions.push(...a,...b,...c);
    for(let j=0;j<3;j++) colors.push(color.r,color.g,color.b);
  }
  for(let i=0;i<42;i++) {
    const x=origin[0]-35+(i*17.37)%104, z=origin[1]-10-(i*13.13)%39;
    const ground=height(x,z)-.18, h=4+(i*1.43)%5;
    for(let j=0;j<6;j++) {
      const a=j*Math.PI/3,b=a+Math.PI/3;
      const p=[x+.16*Math.cos(a),ground,z+.16*Math.sin(a)];
      const q=[x+.16*Math.cos(b),ground,z+.16*Math.sin(b)];
      const tip=[x,ground+h*.8,z];
      tri(p,tip,q,bark);
    }
    for(let tier=0;tier<5;tier++) for(let j=0;j<8;j++) {
      const turn=i*.83+tier*1.19+j*Math.PI/4;
      const y=ground+h*(.27+.145*tier);
      const r=h*(.33-.05*tier)*(.93+.12*Math.sin(j*12.7+i));
      const point=(angle,radius,level)=>[x+radius*Math.cos(angle),level,z+radius*Math.sin(angle)];
      const crown=[x,y+h*.17,z], a=point(turn-.52,r*.68,y), b=point(turn+.52,r*.68,y);
      const tip=point(turn,r,y-h*.075), cap=point(turn,r*.87,y-h*.041);
      tri(crown,tip,a,needle);tri(crown,b,tip,shade);
      const top=[x,y+h*.175,z];
      tri(top,cap,point(turn-.43,r*.64,y+.015*h),snow);
      tri(top,point(turn+.43,r*.64,y+.015*h),cap,snow);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo,new THREE.MeshToonMaterial({vertexColors:true,gradientMap:toon,side:THREE.DoubleSide})));
}
