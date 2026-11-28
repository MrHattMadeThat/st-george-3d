// A sectional illustration of the river. All positions are illustrative.
export function drawRiver(canvas, stage, time) {
  const g = canvas.getContext('2d');
  const width = 900, height = 440;
  g.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  const rect = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
  function shape(points, color) {
    g.fillStyle = color; g.beginPath();
    points.forEach(([x,y], i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
    g.closePath(); g.fill();
  }
  function hill(base, relief, frequency, color) {
    const points = [[0,height]];
    for (let x=0; x<=width; x+=5) points.push([x, base + relief * (Math.sin(x/frequency)+.45*Math.sin(x/37))]);
    shape([...points,[width,height]], color);
  }
  function pine(x,y,s,c) {
    rect(x-s*.035,y-s*.28,s*.07,s*.28,'#534f3d');
    for (let j=0;j<3;j++) {
      const top=y-s+j*s*.21, half=s*(.14+j*.032);
      shape([[x,top],[x+half,top+s*.43],[x-half,top+s*.43]],c);
    }
  }
  function house(x,y,s,wall) {
    g.save(); g.translate(x,y); g.scale(s,s);
    shape([[0,0],[0,-22],[14,-37],[28,-22],[28,0]],wall);
    shape([[28,-22],[65,-30],[65,-8],[28,0]],'#946f50');
    shape([[14,-37],[51,-45],[66,-30],[28,-21]],'#514e45');
    rect(8,-15,7,15,'#534b3d'); rect(19,-17,5,6,'#f4dcaa');
    g.restore();
  }
  function boat(x,y) {
    shape([[x-37,y-5],[x+38,y-5],[x+24,y+6],[x-25,y+6]],'#543f35');
    rect(x-2,y-63,3,59,'#544732');
    shape([[x-5,y-59],[x-30,y-13],[x-5,y-15]],'#f7e9c6');
    shape([[x+2,y-52],[x+25,y-14],[x+2,y-14]],'#dfcba5');
  }
  const snowy = stage === 'landing';
  const sky=g.createLinearGradient(0,0,0,230);
  sky.addColorStop(0,snowy?'#acbfbe':'#adc9c4'); sky.addColorStop(1,'#f5e4bb');
  rect(0,0,width,height,sky);
  g.fillStyle='#f8e6b7'; g.beginPath(); g.arc(704,72,29,0,Math.PI*2); g.fill();
  hill(144,21,92,'#91aaa0'); hill(176,23,125,'#728f82');
  for (let i=0;i<200;i++) pine(i*4.6,192+13*Math.sin(i/23),14+(i*13%15),'#647f6c');
  hill(206,12,118,snowy?'#b4c1af':'#98a580');
  shape([[0,240],[150,226],[340,236],[545,213],[735,213],[900,204],[900,440],[0,440]],'#689b9a');
  for(let i=0;i<90;i++) {
    const x=((i*173+time*(2+i%3))%980)-40, y=247+i*37%185;
    rect(x,y,8+i*7%40,1.5,'#bdd3c4');
  }
  // The left bank recedes towards the meeting of the shore and tidal water.
  shape([[0,189],[170,196],[315,221],[416,227],[350,243],[218,247],[151,266],[0,282]],'#716f59');
  shape([[0,184],[170,191],[315,217],[416,225],[327,232],[182,237],[140,251],[0,269]],snowy?'#dce0cf':'#a8ad80');
  for(let i=0;i<38;i++) pine(i*8-12,198+Math.sin(i)*5+i*.56,29+i*17%29,'#4e6a55');
  if(stage === 'survey') {
    for(let i=0;i<6;i++) {
      const x=95+i*37; rect(x,226+i*.7,2,11,'#734c35');
      shape([[x,226+i*.7],[x+7,229+i*.7],[x,231+i*.7]],'#b75837');
    }
    for(let i=0;i<4;i++) rect(58+i*55,243-i*2,46,2,'#e7dbac');
  }
  if(['return','industry','towns','menu'].includes(stage)) {
    house(319,223,.78,'#cbb58c');
    house(367,221,.46,'#d3bc92');
    for(let i=0;i<7;i++) rect(336+i*7,230,4,12+i%3*3,'#e6eee0');
    const x=339,y=224;
    g.save();g.translate(x,y);g.rotate(time*.55);g.strokeStyle='#654b36';g.lineWidth=3;
    g.beginPath();g.arc(0,0,10,0,Math.PI*2);g.stroke();
    for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(10,0);g.stroke();}g.restore();
  }
  if(stage === 'landing' || stage === 'menu' || stage === 'industry') {
    boat(stage==='landing'?455+Math.max(0,120-time*13):625+12*Math.sin(time*.13),270+1.4*Math.sin(time));
  }
  shape([[0,379],[115,360],[204,372],[285,360],[397,391],[467,411],[620,440],[0,440]],snowy?'#d4d9c8':'#889977');
  if(stage==='towns') {
    house(98,369,.8,'#ae8a63');house(196,373,.62,'#bfac88');
    for(const [x,y,label] of [[95,404,'Letang Peninsula'],[335,177,'Magaguadavic']]) {
      g.font='bold 17px Georgia'; const w=g.measureText(label).width;rect(x-7,y-19,w+14,26,'#f5f0df');g.fillStyle='#27453c';g.fillText(label,x,y);
    }
  } else {
    for(let i=0;i<10;i++) pine(i*20-25,385+10*Math.sin(i),44+i*19%50,'#3f5c4b');
  }
  if(stage==='industry') shape([[471,312],[584,312],[570,325],[482,325]],'#504c3e'); // loaded scow
  if(stage==='industry') for(let i=0;i<3;i++) {
    const x=488+i*28;
    rect(x,294,26,20,'#aa7163');shape([[x,294],[x+8,289],[x+34,289],[x+26,294]],'#d59980');
    shape([[x+26,294],[x+34,289],[x+34,308],[x+26,314]],'#845b50');
  }
  if(snowy) for(let i=0;i<110;i++) rect((i*79+time*8)%900,(i*47+time*18)%430,2,2,'#f1f4e8');
}

