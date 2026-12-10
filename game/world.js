// Emberbrook's procedural Three.js sets. World units are independent of the
// logical farm coordinates used by saves, the farming rules and the keyboard.
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color,
  ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage,
  Float32BufferAttribute, FogExp2, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  MeshPhongMaterial, Object3D, PCFShadowMap, PerspectiveCamera, PlaneGeometry,
  PointLight, Raycaster, RingGeometry, Scene, SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3,
  WebGLRenderer,
} from 'three';

const boxGeo = new BoxGeometry();
const roundGeo = new SphereGeometry(1, 12, 8);
const rockGeo = new IcosahedronGeometry(1, 0);
const crownGeo = new IcosahedronGeometry(1, 1);
const tubeGeo = new CylinderGeometry(1, 1, 1, 8);
const taperGeo = new CylinderGeometry(.62, 1, 1, 8);
const coneGeo = new ConeGeometry(1, 1, 8);
const discGeo = new CircleGeometry(1, 48).rotateX(-Math.PI / 2);
const ringGeo = new RingGeometry(.929, 1, 48).rotateX(-Math.PI / 2);
const up = new Vector3(0, 1, 0);
const materials = new Map();
const sharedGeometry = new Set([boxGeo,roundGeo,rockGeo,crownGeo,tubeGeo,taperGeo,coneGeo,discGeo,ringGeo]);
const privateMaterial=(mat)=>{mat.userData.ownedBySet=true;return mat};
const color = (value) => new Color(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const sample = (list, i) => list[i % list.length];
const hash = (i) => { const n = Math.sin(i * 131.734 + 1.732) * 43758.5453; return n - Math.floor(n); };
const range = (i, min, max) => min + hash(i) * (max - min);

const palettes = [
  { grass: '#819653', light: '#b5b86d', dark: '#5b7449', pine: '#3b7259', leaves: ['#5c873f','#90a64a','#b1b95e','#e89c9a','#dca9a4'] },
  { grass: '#658957', light: '#a4a65d', dark: '#3e6e53', pine: '#37694f', leaves: ['#4d894c','#72a650','#90ae57','#a4af52','#579052'] },
  { grass: '#8c8d4f', light: '#b6a763', dark: '#5a6d42', pine: '#4f745c', leaves: ['#a6442e','#d37332','#df923c','#edbc59','#9c5634'] },
  { grass: '#b3c8cb', light: '#f2f1e3', dark: '#78959d', pine: '#577f81', leaves: ['#9db5bb','#c3d0d3','#e3e5dc','#bccdd3','#e3e5dc'] },
];
const stones = ['#6a6861','#82796b','#a29780','#777664','#b0a38b','#948c77'];
const timber = ['#663e2b','#8b563b','#754833','#a46f4c'];
const roofs = ['#a85238','#bc6343','#ca7552','#97402e','#b65c3e'];
const moss = ['#5b7545','#6c8147','#8d934d'];

function material(paint) {
  if (typeof paint !== 'string') return paint;
  if (!materials.has(paint)) materials.set(paint, new MeshLambertMaterial({color: paint}));
  return materials.get(paint);
}

function model(parent, geometry, paint, x, y, z, sx, sy, sz, cast = true) {
  const mesh = new Mesh(geometry, material(paint));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const block = (p,c,x,y,z,w,h,d,cast) => model(p,boxGeo,c,x,y,z,w,h,d,cast);
const ball = (p,c,x,y,z,w,h,d,cast) => model(p,roundGeo,c,x,y,z,w,h,d,cast);
const pebble = (p,c,x,y,z,w,h,d,cast) => model(p,rockGeo,c,x,y,z,w,h,d,cast);

function beam(parent, paint, a, b, radius, geometry = boxGeo, cast = true) {
  const direction = new Vector3().subVectors(b, a);
  const mesh = model(parent, geometry, paint, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2,
    radius, direction.length(), radius, cast);
  if (direction.lengthSq()) mesh.quaternion.setFromUnitVectors(up, direction.normalize());
  return mesh;
}

function group(parent, x = 0, y = 0, z = 0) {
  const object = new Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

// Static props with matching geometry & material share a draw call. Their
// instance matrices are local to the set, so animated sets can still move.
function batch(source, target) {
  source.updateMatrixWorld(true);
  const buckets = new Map();
  const inverse = new Matrix4().copy(source.matrixWorld).invert();
  source.traverse((mesh) => {
    if (!mesh.isMesh) return;
    if(mesh.material.userData.unbatched){
      const standalone=mesh.clone();
      const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
      matrix.decompose(standalone.position,standalone.quaternion,standalone.scale);
      target.add(standalone);
      return;
    }
    const key = [mesh.geometry.id, mesh.material.id, mesh.castShadow].join('/');
    if (!buckets.has(key)) buckets.set(key, { mesh, matrices: [] });
    buckets.get(key).matrices.push(new Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
  });
  for (const {mesh, matrices} of buckets.values()) {
    const instance = new InstancedMesh(mesh.geometry, mesh.material, matrices.length);
    matrices.forEach((matrix, i) => instance.setMatrixAt(i, matrix));
    instance.castShadow = mesh.castShadow;
    instance.receiveShadow = mesh.receiveShadow;
    target.add(instance);
  }
  return target;
}

const xFor = (x) => (x - 471) / 44 + 1.05;
const zFor = (y) => (y - 430) / 35 + .9;
const rise = (row, rows) => .34 + .56 * (rows - 1 - row);
const ground = (x,z) => Math.max(-.46, -.27 + .14*Math.sin(x*.43+z*.22) + .10*Math.cos(z*.56-x*.12));
const riverX = (z) => -13.2 + 1.55*Math.sin((z+10)*.179) + .042*(z+8);
const riverWidth = (z) => 1.25 + 2.75*Math.exp(-Math.pow((z-7.4)/4.6,2));
const waterY = -.56;
function soilHeight(x,z) {
  const dist = Math.abs(x-riverX(z));
  const river = 1 - clamp((dist-riverWidth(z)+.18)/.8,0,1);
  return ground(x,z) - river*1.48;
}

function terrain(p, palette, season) {
  const segments = 114;
  const geometry = new PlaneGeometry(146, 116, segments, segments);
  geometry.rotateX(-Math.PI/2);
  geometry.translate(0,0,-32);
  const positions = geometry.attributes.position;
  const colors = [];
  const base = color(palette.grass), dark = color(palette.dark), light = color(palette.light);
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), z=positions.getZ(i);
    positions.setY(i,soilHeight(x,z));
    const t = Math.sin(x*.55+z*.31)*.20+Math.cos(z*.44-x*.73)*.18+hash(i)*.48+.16;
    const bank = Math.abs(x-riverX(z))-riverWidth(z);
    const c = bank<.65 ? color(season===3?'#92a8ac':'#807257') : dark.clone().lerp(base,t).lerp(light, .21+t*.28);
    colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const land = model(p,geometry,privateMaterial(new MeshLambertMaterial({vertexColors:true})),0,0,0,1,1,1,false);
  land.receiveShadow=true;
}

function ridge(p, depth, base, height, paint, seed) {
  const geo = new PlaneGeometry(180,36,66,12).rotateX(-Math.PI/2);
  const pos = geo.attributes.position;
  const shades = [];
  const main = color(paint);
  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i), dz=pos.getZ(i), z = dz + depth;
    const cross = Math.sin((dz+18)/36*Math.PI);
    const peaks = .43+.22*Math.sin(x*.124+seed)+.19*Math.sin(x*.261+seed*.5)+.13*Math.cos(x*.075-seed);
    const y = base + cross*height*(peaks+hash(i+seed)*.17);
    pos.setXYZ(i,x,y,z);
    const c=main.clone().multiplyScalar(.78+.38*hash(i*3+seed)+.22*cross);
    shades.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new Float32BufferAttribute(shades,3));
  geo.computeVertexNormals();
  model(p,geo,privateMaterial(new MeshLambertMaterial({vertexColors:true})),0,0,0,1,1,1,false);
}

function tree(p,x,y,z,size,palette,seed,kind='broad',fruit=false) {
  const t=group(p,x,y,z);
  t.scale.setScalar(size);
  t.rotation.y=hash(seed)*6.28;
  if(kind==='pine'){
    model(t,taperGeo,'#624836',0,1.12,0,.13,2.35,.13);
    for(let j=0;j<5;j++){
      const c=color(palette.pine).multiplyScalar(.72+j*.106).getHexString();
      const branch=model(t,coneGeo,'#'+c,0,1.07+j*.47,0,1.04-j*.175,1.68-j*.11,1.04-j*.175);
      branch.rotation.y=.49*j;
      if(palette===palettes[3]){
        model(t,coneGeo,'#c8d9dd',.05,1.28+j*.45,.04,.83-j*.136,1.46-j*.10,.88-j*.146);
      }
    }
    return t;
  }
  const bark = palette===palettes[3] ? '#6f6057' : '#68452f';
  model(t,taperGeo,bark,0,.91,0,.16,1.84,.16);
  for(let j=0;j<10;j++){
    const a=j*2.399, r=j<2?.18:range(seed+j,.35,1.02), by=range(seed*2+j,1.36,2.48)+(1-r)*.73;
    const px=Math.cos(a)*r,pz=Math.sin(a)*r;
    if(j>3) beam(t,bark,new Vector3(0,.8+j*.035,0),new Vector3(px,by,pz),.065,taperGeo);
    const c=sample(palette.leaves, Math.floor(hash(seed*.67+j)*palette.leaves.length));
    const shape=model(t,crownGeo,c,px,by,pz,.70+(1-r)*.32,.58+(1-r)*.44,.65+(1-r)*.28);
    shape.rotation.set(hash(j)*.72,j*.78,.23);
    if(fruit&&j>1)ball(t,'#c94532',px+.18,by-.39,pz+.48,.104,.09,.103);
  }
  return t;
}

function grass(p,x,z,seed,palette,flower = false, y = ground(x,z)) {
  const h=range(seed,.08,.29);
  const c=seed%3===0?palette.dark:palette.light;
  for(let k=0;k<3;k++){
    const m=pebble(p,c,x+(k-1)*.087,y+h*.44,z+range(seed+k,-.1,.1),.035,h*(.65+k*.12),.05,false);
    m.rotation.z=(k-1)*.4;
  }
  if(flower){
    const c=sample(['#f4d178','#ecae9c','#f5df9d','#b187ab','#fff0b8'],seed);
    const len=range(seed*6,.16,.36);
    model(p,tubeGeo,palette.dark,x,y+len/2,z,.021,len,.018,false);
    for(let i=0;i<5;i++)ball(p,c,x+Math.cos(i*1.2566)*.072,y+len,z+Math.sin(i*1.2566)*.062,.068,.035,.057,false);
    ball(p,'#dd952f',x,y+len+.025,z,.043,.033,.043,false);
  }
}

function stoneLine(parent,x1,z1,x2,z2,y,pieces,layers,seed=0) {
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
  for(let k=0;k<layers;k++){
    for(let j=0;j<pieces;j++){
      const i=j+k*pieces+seed,n=clamp((j+.5+(k%2?.23:0))/pieces,.014,.986);
      const mesh=pebble(parent,sample(stones,Math.floor(hash(i)*stones.length)),x1+dx*n,
        y+k*.235+range(i+13,-.026,.026),z1+dz*n,len/pieces*range(i,.53,.71),range(i*3,.14,.195),.21);
      mesh.rotation.set(.17,Math.atan2(-dz,dx)+range(i,-.14,.14),range(i*2,-.2,.2));
    }
  }
}

function fence(p,x1,z1,x2,z2,y,count) {
  const a=new Vector3(x1,y,z1), b=new Vector3(x2,y,z2);
  for(let j=0;j<=count;j++){
    const pt=a.clone().lerp(b,j/count);
    block(p,sample(timber,j),pt.x,y+.42,pt.z,.17,.9,.17);
    model(p,coneGeo,'#98705a',pt.x,y+.945,pt.z,.14,.15,.14);
  }
  for(const h of [.33,.64]){
    const A=a.clone().add(new Vector3(0,h,0)), B=b.clone().add(new Vector3(0,h,0));
    beam(p,'#99704c',A,B,.105);
  }
}

function windowFrame(p,x,y,z,w,h,glow) {
  block(p,'#563728',x,y,z,w+.13,h+.12,.12);
  block(p,glow,x,y,z+.07,w,h,.046);
  block(p,'#e3b388',x,y,z+.106,.04,h,.034);
  block(p,'#e3b388',x,y,z+.106,w,.039,.034);
  block(p,'#ad815b',x,y-h*.5,z+.13,w+.23,.091,.23);
  for(const v of [-1,1]) block(p,'#667a65',x+v*(w*.63),y,z+.09,w*.2,h*.96,.064);
}

function cottage(p, x, y, z, size, glow, style='farm', snowy=false) {
  const b=group(p,x,y,z);
  b.scale.setScalar(size);
  const w=style==='farm'?4.52:3.5,h=2.19,d=3.02,rise=1.58;
  const plaster=style==='farm'?'#d3b284':'#cfb396';
  block(b,'#8b7d66',0,.08,0,w+.3,.36,d+.24);
  block(b,plaster,0,h*.5+.22,0,w,h,d);
  const gable=new BufferGeometry();
  gable.setAttribute('position', new Float32BufferAttribute([
    -w/2,h+.2,d/2,w/2,h+.2,d/2,0,h+rise+.2,d/2,
    w/2,h+.2,-d/2,-w/2,h+.2,-d/2,0,h+rise+.2,-d/2,
  ],3));
  gable.computeVertexNormals();
  model(b,gable,plaster,0,0,0,1,1,1);
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const t=(j+.5)/6, xx=side*(w/2+.23)*t, yy=h+rise+.27-rise*t;
      const roof=block(b,sample(roofs,j+1),xx,yy,0,(w/2+.28)*.235,.16,d+.55);
      roof.rotation.z=-side*Math.atan2(rise,w/2+.23);
      for(let k=0;k<12;k++){
        const zz=-(d+.53)/2+(k+.5+(j%2?.18:0))*(d+.50)/12;
        const tile=block(b,sample(roofs,Math.floor(hash(j*15+k+side)*5)),xx,yy+.067,zz,(w/2+.3)*.226,.075,.282);
        tile.rotation.z=roof.rotation.z;
        if(snowy&&(hash(j*11+k*13+side)>.38||j<2))block(b,sample(['#dce8e9','#c5d8de','#e5e9dd'],j+k),xx,yy+.119,zz,(w/2+.31)*.24,.062,.273).rotation.z=roof.rotation.z;
      }
    }
    block(b,'#795139',side*w*.477,1.25,d/2+.048,.16,2.1,.17);
    block(b,'#795139',side*w*.477,1.25,-d/2-.048,.16,2.1,.17);
    beam(b,'#734631',new Vector3(0,h+rise+.35,d/2+.28),new Vector3(side*(w/2+.25),h+.21,d/2+.28),.18);
    windowFrame(b,side*w*.31,1.32,d/2+.06,.72,.83,glow);
  }
  block(b,'#754731',0,h+.15,d/2+.09,w+.12,.17,.14);
  block(b,'#754731',0,h+rise+.28,0,.17,.18,d+.72);
  block(b,'#684633',0,.95,d/2+.075,1.04,1.57,.17);
  block(b,'#657464',0,.96,d/2+.18,.81,1.46,.09);
  for(let i=0;i<5;i++)block(b,'#78826a',(i-2)*.135,.95,d/2+.23,.018,1.33,.014);
  ball(b,'#d8a55d',.25,.95,d/2+.25,.045,.045,.045);
  block(b,'#aa997d',0,.14,d/2+.33,1.34,.18,.56);
  block(b,'#c0ac8b',0,.035,d/2+.59,1.51,.16,.54);
  block(b,'#82543e',.9,h+1.28,-.61,.58,1.63,.58);
  for(let i=0;i<6;i++)block(b,sample(stones,i+2),.9,h+.61+i*.245,-.296,.52,.09,.036);
  block(b,'#705347',.9,h+2.08,-.61,.74,.19,.74);
  windowFrame(b,0,h+.70,d/2+.035,.43,.58,glow);
  if(style==='farm'){
    for(const side of [-1,1]){
      const little=group(b,side*(w/2+.30),.60,d/2-.1);
      for(let i=0;i<3;i++) model(little,tubeGeo,sample(timber,i),.22*side,-.32+i*.25,0,.25,.48,.25).rotation.z=Math.PI/2;
    }
  }
  return b;
}

function mill(p, x, y, z, glow) {
  const g=group(p,x,y,z);
  model(g,new CylinderGeometry(1.12,1.54,3.56,10),'#c0ad89',0,1.74,0,1,1,1);
  model(g,coneGeo,'#87503c',0,4.08,0,1.61,1.71,1.61).rotation.y=.2;
  model(g,tubeGeo,'#8b6d51',0,3.48,0,1.19,.15,1.19);
  block(g,'#674735',0,.73,1.36,.69,1.40,.17);
  windowFrame(g,.70,2.03,.99,.36,.58,glow);
  for(let i=0;i<32;i++){
    const a=i*2.4,iy=.19+(i%9)*.28,r=1.51-iy*.11;
    const m=block(g,sample(stones,i),r*Math.cos(a),iy,r*Math.sin(a),.46,.113,.052);
    m.rotation.y=Math.PI/2-a;
  }
  const arms=new Group();
  const root=group(arms);
  for(let i=0;i<4;i++){
    const arm=group(root);
    arm.rotation.z=i*Math.PI/2;
    block(arm,'#694934',0,1.14,0,.13,2.42,.15);
    block(arm,'#e9d7b1',.26,1.63,.002,.52,1.52,.062);
    for(let j=0;j<8;j++)block(arm,'#927253',.25,.91+j*.205,.055,.63,.04,.035);
    block(arm,'#927253',.52,1.63,.055,.039,1.65,.036);
  }
  ball(root,'#bf9a67',0,0,.11,.24,.24,.25);
  return {
    source: g,
    sails: batch(arms,group(p,x,y+2.93,z+1.55)),
  };
}

function footbridge(p,x,z) {
  const b=group(p,x,.05,z);
  for(let i=0;i<23;i++){
    const dx=(i-11)*.29, y=.61*(1-(dx/3.55)**2);
    const plank=block(b,sample(timber,i),dx,y,0,.274,.16,1.73);
    plank.rotation.z=-dx*.093;
    for(const side of [-1,1]){
      block(b,'#7a5138',dx,y-.14,.69*side,.295,.23,.16);
      if(i%4===0)block(b,'#866041',dx,y+.36,.84*side,.13,.80,.15);
      if(i<22)block(b,'#ba8a5f',dx+.14,y+.74,.84*side,.303,.12,.13).rotation.z=-dx*.092;
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++)pebble(b,sample(stones,i),side*3.25+i*.08,.05,(i-2.5)*.32,.44,.32,.42);
  }
}

function path(p, points, width, palette) {
  const vertices=[], shades=[];
  const c=color(palette===palettes[3]?'#9faaa1':'#b3946d');
  const steps=points.length-1;
  for(let step=0;step<steps;step++){
    const [x,z]=points[step], [xx,zz]=points[step+1];
    const distance=Math.hypot(xx-x,zz-z), dx=(zz-z)/distance,dz=(x-xx)/distance;
    const n=Math.ceil(distance/.37);
    for(let k=0;k<n;k++){
      const corners=[];
      for(const [f,side] of [[0,-1],[0,1],[1,-1],[1,1]]){
        const t=(k+f)/n,j=step*149+k+f, offset=side*width*(.40+.13*hash(j+3*side));
        const px=x+(xx-x)*t+dx*offset,pz=z+(zz-z)*t+dz*offset;
        corners.push([px,ground(px,pz)+.041,pz]);
      }
      for(const id of [0,1,2,2,1,3]){
        vertices.push(...corners[id]);
        const tint=c.clone().multiplyScalar(.80+.24*hash(step*72+k*2+id));
        shades.push(tint.r,tint.g,tint.b);
      }
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new Float32BufferAttribute(shades,3));
  geo.computeVertexNormals();
  model(p,geo,privateMaterial(new MeshLambertMaterial({vertexColors:true,side:DoubleSide})),0,0,0,1,1,1,false);
}

function waterMaterial(paint) {
  const clock={value:0};
  const mat=new MeshPhongMaterial({color:paint,shininess:80,specular:'#94bfb7',side:DoubleSide});
  mat.userData.unbatched=true;
  mat.onBeforeCompile=(shader)=>{
    shader.uniforms.valleyTime=clock;
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 valleyWater;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvalleyWater = (modelMatrix * vec4(position,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec3 valleyWater; uniform float valleyTime;').replace('#include <color_fragment>',`
      #include <color_fragment>
      float ripple = sin(valleyWater.z * 10. + valleyWater.x * .92 + sin(valleyWater.x * 2.8 + valleyWater.z) * 1.4 - valleyTime * 2.8);
      float glint = smoothstep(.68, 1., ripple) * (.52 + .48 * sin(valleyWater.x * 8.9 - valleyWater.z * .82));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.89,.79),glint*.27);
    `);
  };
  return {mat,clock};
}

function river(p, mat) {
  const v=[];
  for(let i=0;i<92;i++){
    const corners=[];
    for(const [f,s] of [[0,-1],[0,1],[1,-1],[1,1]]){
      const z=-20+(i+f)*.55;
      corners.push([riverX(z)+s*(riverWidth(z)+.3),waterY,z]);
    }
    for(const j of [0,1,2,2,1,3])v.push(...corners[j]);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(v,3));
  geo.computeVertexNormals();
  model(p,geo,mat,0,0,0,1,1,1,false);
}

function waterfall(p, mat, season) {
  const z=-10.5,x=riverX(z)-.35;
  for(let i=0;i<37;i++){
    const off=range(i*5,-4.9,4.5), zz=z-range(i*3,.17,2.5);
    const h=range(i+17,.85,2.5) + (Math.abs(off)>1.6?range(i*9,1.15,3.65):1.68);
    const stone=pebble(p,sample(stones,i+2),x+off,h*.38-.38,zz,range(i*3,.64,1.55),h*.64,range(i*3,1,2.5));
    stone.rotation.y=i*.7;
    if(i%3!==0)pebble(p,season===3?'#d6e2e5':sample(moss,i),stone.position.x,h*.88-.28,zz,.72,.20,.97);
  }
  const curves=[[-2.6,3.9,-12.1],[-1.12,3.72,-11.4],[-.31,2.41,-10.84],[.03,.82,-10.43],[.76,-.57,-9.38],[1.65,-.55,-8.68]];
  const spill=[];
  for(let i=0;i<curves.length-1;i++){
    const sides=[];
    for(const [f,j] of [[0,-1],[0,1],[1,-1],[1,1]]){
      const [off,y,zz]=curves[i+f];
      sides.push([x+off+j*(.68+(i+f)*.064),y,zz]);
    }
    for(const id of [0,1,2,2,1,3])spill.push(...sides[id]);
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(spill,3));
  geo.computeVertexNormals();
  model(p,geo,mat,0,0,0,1,1,1,false);
  const threads=['#d0f3df','#eff7d4','#aadcd1','#eaf4e1'];
  for(let i=0;i<12;i++){
    for(let j=0;j<curves.length-1;j++){
      const [xa,ya,za]=curves[j], [xb,yb,zb]=curves[j+1], offset=range(i,-.73,.73);
      beam(p,sample(threads,i),new Vector3(x+xa+offset,ya+.045,za+.034),
        new Vector3(x+xb+offset,yb+.045,zb+.034),range(i, .009,.051),tubeGeo,false);
    }
  }
  for(let i=0;i<26;i++){
    const a=hash(i)*6.28,r=range(i*5,.14,1.75);
    ball(p,sample(threads,i),x+.85+Math.cos(a)*r,waterY+.05+hash(i*5)*.11,-9+Math.sin(a)*r,
      range(i+3,.045,.24),range(i+5,.022,.11),range(i+4,.07,.29),false);
  }
}

function buildTerraces(p, season, grid) {
  const palette=palettes[season];
  const {columns,rows}=grid;
  const width=706/44, depth=392/35/rows, left=xFor(118);
  const edge=left+width+.29;
  for(let row=0;row<rows;row++){
    const height=rise(row,rows);
    const front=zFor(232)+(row+1)*depth;
    const back=front-depth;
    block(p,'#635345',left+width/2,(height-.59)/2,(front+back)*.5,width+.67,height+.59,depth+.019);
    block(p,palette.grass,left+width/2,height-.11,(front+back)*.5,width+.68,.21,depth+.026);
    // Two staggered courses, with a thick coping along each exposed riser.
    stoneLine(p,left-.31,front+.032,edge,front+.032,height-.48,Math.floor(width/.43),2,row*200);
    stoneLine(p,left-.34,back,left-.34,front,height-.50,Math.ceil(depth/.43),2,row*95);
    stoneLine(p,edge,back,edge,front,height-.47,Math.ceil(depth/.43),2,row*81);
    if(row===rows-1)stoneLine(p,left-.26,front+.10,edge,front+.1,height-.69,31,2,500);
    const coping=season===3?'#c6d4d6':'#a79b76';
    block(p,coping,left+width*.5,height+.016,front-.03,width+.59,.154,.18);
    block(p,coping,left-.27,height-.015,(front+back)*.5,.18,.13,depth);
    const stairsX=left-.88;
    for(let i=0;i<4;i++){
      const high=height-i*.145;
      const stepZ=front-.47+i*.33;
      block(p,sample(stones,i+2),stairsX,high-.15,stepZ,.88,.31,.39);
      block(p,coping,stairsX,high+.01,stepZ,.91,.10,.42);
    }
    if(row%2===0){
      block(p,sample(timber,row),edge+.14,height+.28,front-.10,.13,.53,.13);
      const accent = group(p,edge+.35,height+.14,front-.24);
      model(accent,taperGeo,'#996848',0,0,0,.18,.32,.18);
      grass(accent,0,.01,2+row,palette,true,.18);
    }
    for(let col=0;col<columns;col++){
      const seed=row*columns+col;
      if(hash(seed*21)>.55)grass(p,left+(col+.32)*width/columns,back+.07,seed,palette,hash(seed)>.6,height+.02);
    }
  }
  const crest=rise(0,rows);
  for(let i=0;i<27;i++){
    const x=left-.28+i*.626,z=zFor(232)-.78;
    block(p,sample(stones,i+2),x,crest+.33,z,.615,.29,.75);
    block(p,'#a99b81',x,crest+.52,z-.31,.62,.17,.16);
    block(p,'#a99b81',x,crest+.52,z+.31,.62,.17,.16);
  }
  p.userData.aqueduct = {x:left+width*.51, y:crest+.49, z:zFor(232)-.78};
}

function growCrop(p,crop,stage,x,y,z,w,d,seed) {
  const plant=group(p,x,y,z);
  const grain=/wheat|rye|corn|barley|oat|rice|millet|quinoa/.test(crop.id);
  const flowers=/tulip|lily|rose|poppy|saffron|lavender|sunflower|dahlia|chrys|aster|pansy|snowdrop|cosmos|marigold/.test(crop.id);
  const round=/pumpkin|melon|squash|gourd|cabbage|lettuce|cauliflower|broccoli|kale/.test(crop.id);
  const root=/beet|carrot|parsnip|radish|turnip|garlic|onion|potato/.test(crop.id);
  const cluster=/grape|berry|pea|bean|currant/.test(crop.id);
  const stalkH=[.115,.31,.57,grain||flowers?.95:.72][stage];
  const leafTones=[crop.leaf,'#'+color(crop.leaf).lerp(color('#c1c667'),.37).getHexString(),'#'+color(crop.leaf).multiplyScalar(.72).getHexString()];
  const n=stage===0?3:grain?12:round?3:stage===1?5:7;
  for(let j=0;j<n;j++){
    const a=j*2.399+seed*.9,r=.19+.85*Math.sqrt(j/n);
    const xx=x+Math.cos(a)*w*.36*r, zz=z+Math.sin(a)*d*.35*r;
    const h=stalkH*range(j+seed*3,.66,1.15);
    const span=Math.min(w,d)*(.08+stage*.018);
    const joint=new Vector3(xx,y+h*.77,zz);
    const base=new Vector3(xx,y+.01,zz);
    if(stage===0) {
      pebble(p,'#b99461',xx,y+.023,zz,.043,.021,.032,false);
      ball(p,leafTones[0],xx+.024,y+.073,zz,.065,.031,.041,false).rotation.z=.42;
      ball(p,leafTones[1],xx-.033,y+.087,zz-.019,.052,.029,.032,false).rotation.z=-.49;
      continue;
    }
    beam(plant,leafTones[2],new Vector3(base.x-x,base.y-y,base.z-z),new Vector3(joint.x-x,joint.y-y,joint.z-z),grain?.023:.036,taperGeo,false);
    for(let l=0;l<(grain?2:5);l++){
      const phase=l*2.37+a, lh=h*(.23+l*.105), scale=leafTones[l%3];
      const leaf=pebble(p,scale,xx+Math.cos(phase)*span*.68,y+lh,zz+Math.sin(phase)*span*.68,
        span*1.25,grain?.035:span*.42,span*.53,false);
      leaf.rotation.set(.04,-phase,.40+l*.081);
    }
    if(stage<2) continue;
    if(grain) {
      const head=pebble(p,stage===3?crop.col:'#adc370',xx,y+h*.89,zz,.073,h*.27,.071,false);
      head.rotation.z=Math.cos(a)*.29;
      if(stage===3&&j%3===0)beam(p,'#f4cf78',new Vector3(xx,y+h*.86,zz),new Vector3(xx+.065,y+h*1.25,zz),.011,taperGeo,false);
    } else if(round) {
      const r2=span*(stage===3?1.44:.85);
      ball(p,stage===3?crop.col:leafTones[0],xx,y+r2*.72,zz,r2,r2*.72,r2*.96,false);
      if(stage===3){
        const shade='#'+color(crop.col).lerp(color('#ffdc81'),.29).getHexString();
        for(let slot=0;slot<6;slot++){
          const th=slot*1.047;
          ball(p,shade,xx+Math.cos(th)*r2*.38,y+r2*.74,zz+Math.sin(th)*r2*.40,r2*.62,r2*.71,r2*.54,false).rotation.y=-th;
        }
        model(p,taperGeo,leafTones[2],xx,y+r2*1.55,zz,.045,.094,.045,false).rotation.z=.28;
      }
    } else if (flowers) {
      const petal=stage===3?crop.col:leafTones[1];
      for(let k=0;k<5;k++){
        const th=k*1.2566;
        ball(p,petal,xx+Math.cos(th)*span*.61,y+h*.83,zz+Math.sin(th)*span*.61,span*.56,span*.35,span*.52,false);
      }
      ball(p,'#e8a945',xx,y+h*.92,zz,span*.42,span*.25,span*.42,false);
    } else if(root){
      model(p,taperGeo,stage===3?crop.col:leafTones[1],xx,y+.06,zz,span*.69,span*.91,span*.69,false);
    } else {
      for(let k=0;k<(cluster?5:2);k++){
        const th=k*2.39+a,r2=span*(cluster?.44:.69);
        ball(p,stage===3?crop.col:leafTones[1],xx+Math.cos(th)*span*.53,y+h*.61+(k%3)*.057,
          zz+Math.sin(th)*span*.53,r2,r2*(cluster?1:1.24),r2,false);
      }
    }
  }
}

function person(p, coat, hat, farmer=false) {
  const source=new Group(), h=farmer?1.2:1;
  const trousers=farmer?'#364e55':'#595249';
  for(const side of [-1,1]){
    ball(source,'#523525',side*.126,.09,.053,.11,.11,.165);
    block(source,trousers,side*.118,.27,0,.16,.30,.17);
    ball(source,coat,side*.253,.56,.018,.092,.207,.105).rotation.z=side*.26;
    ball(source,'#e6aa75',side*.296,.422,.052,.064,.072,.069);
  }
  ball(source,coat,0,.59,0,.238,.271,.164);
  block(source,farmer?'#b48049':'#e1c397',0,.48,.143,.344,.065,.056);
  if(farmer){
    block(source,'#c7a367',0,.665,.145,.27,.27,.053);
    for(const side of [-1,1])block(source,'#eac694',side*.11,.777,.115,.052,.25,.067);
    block(source,'#a35b3e',0,.55,-.17,.36,.38,.18);
    block(source,'#d29961',0,.68,-.267,.35,.12,.035);
  }
  ball(source,'#693e2a',0,.908,-.031,.191,.218,.170);
  ball(source,'#e6ae7a',0,.905,.054,.174,.186,.155);
  for(const side of [-1,1])ball(source,'#413128',side*.062,.935,.194,.019,.027,.016);
  ball(source,'#f9be87',0,.885,.203,.039,.034,.038);
  model(source,tubeGeo,hat,0,1.055,0,.283,.055,.263);
  model(source,taperGeo,hat,0,1.135,0,.182,.152,.171);
  model(source,tubeGeo,farmer?'#84533c':'#b58453',0,1.081,0,.189,.034,.177);
  if(farmer){ // v35: thumbnail-readable outline ring under the farmer
    model(source,tubeGeo,'#fff3cf',0,.015,0,.46,.03,.46);
    model(source,tubeGeo,'#2b2118',0,.008,0,.54,.016,.54);
  }
  const actor=batch(source,group(p));
  actor.scale.setScalar(h);
  return actor;
}

const animalDefs = {
  chickens:{kind:'hen', body:'#f5d8b2', head:'#f8dcaf', size:.69, keys:'eggs'},
  cows:{kind:'hoof',body:'#e6ccaf', head:'#b27855', size:1.43, keys:'milk'},
  sheep:{kind:'wool',body:'#eee0c7',head:'#675647',size:1.00,keys:'flock'},
  goats:{kind:'hoof',body:'#b5a78e',head:'#d0ba9b',size:.91,keys:'flock'},
  pigs:{kind:'hoof',body:'#d99482',head:'#edaa98',size:.81},
  ducks:{kind:'duck',body:'#a48b61',head:'#447459',size:.67,keys:'fish'},
  horses:{kind:'hoof',body:'#99593c',head:'#a56847',size:1.31},
  rabbits:{kind:'pet',body:'#d7b887',head:'#e4c7a3',size:.52},
  alpacas:{kind:'wool',body:'#eac890',head:'#ebcc9e',size:1.13,keys:'flock'},
  donkeys:{kind:'hoof',body:'#948f88',head:'#b2a899',size:1.13},
  turkeys:{kind:'hen',body:'#98654e',head:'#a95b42',size:.81,keys:'eggs'},
  dog:{kind:'pet',body:'#ba8051',head:'#b37c4d',size:.78,keys:'dog'},
  cat:{kind:'pet',body:'#d3844b',head:'#e49955',size:.66,keys:'cat'},
};

function animal(p, name, def) {
  const source=new Group(), {kind,body,head}=def;
  const face = kind==='hen'||kind==='duck';
  const pet=kind==='pet';
  const long = name==='alpacas'||name==='horses'||name==='donkeys';
  const wool=kind==='wool';
  const y=face?.36:pet?.37:.56, r=face?.32:pet?.43:.63;
  if(kind!=='duck'){
    for(const side of [-1,1])for(const sign of (face?[1]:[-1,1])){
      block(source,face?'#bc8254':head,sign*r*.58,y*.385,side*r*.39,.094,y*.75,.083);
      ball(source,face?'#d09560':'#624835',sign*r*.59,.046,side*r*.40,.082,.049,.076);
    }
  }
  ball(source,body,0,y,0,r,r*.57,r*.53);
  if(wool)for(let j=0;j<15;j++){
    const a=j*2.399;
    ball(source,body,range(j*2,-r*.74,r*.83),y+.19*Math.sin(a),.27*Math.cos(a),.20,.17,.18);
  }
  if(name==='cows'){
    for(let j=0;j<5;j++)ball(source,'#805636',range(j*2,-.49,.50),.60+.21*Math.sin(j*2.39),.31*Math.cos(j*2.39),.16,.16,.085);
  }
  const hy=y+(long?.48:.18), hx=r*.89;
  if(!face)beam(source,body,new Vector3(r*.51,y,0),new Vector3(hx,hy,0),wool?.16:.21,tubeGeo);
  ball(source,head,hx,hy,0,face?.16:.23,face?.17:.19,face?.148:.166);
  ball(source,face?'#e79c42':name==='pigs'?'#f0b4a9':'#d8b18c',hx+.149,hy-.075,0,.136,.082,.126);
  for(const side of [-1,1]){
    ball(source,'#472f29',hx+.058,hy+.026,side*.138,.028,.027,.024);
    if(!face){
      const ear=breedEar(source,name,head,hx-.047,hy+.153,side*.111);
      ear.rotation.x=side*.40;
    }
  }
  if(face){
    ball(source,'#963c32',hx-.018,hy+.159,0,.094,.068,.042);
    for(const side of [-1,1])ball(source,head,-.078,y+.031,side*.185,.212,.113,.051);
    if(name==='turkeys')for(let j=0;j<7;j++){
      const a=(j-3)*.29;
      ball(source,sample(['#935c45','#b48055','#684533'],j),-.275,y+.27*Math.cos(a),Math.sin(a)*.41,.099,.25,.12).rotation.x=-a;
    }
  }else{
    beam(source,head,new Vector3(-r*.83,y+.09,0),new Vector3(-r- .22,y+(pet?.37:-.12),0),.07,taperGeo);
  }
  const actor=batch(source,group(p));
  actor.scale.setScalar(def.size);
  return actor;
}

function breedEar(p,name,head,x,y,z){
  if(name==='goats'||name==='cows')return model(p,coneGeo,'#d5c19a',x,y+.045,z,.055,.18,.047);
  if(name==='cat')return model(p,coneGeo,head,x,y,z,.082,.128,.072);
  return ball(p,head,x,y,z,.073,name==='rabbits'?.235:name==='donkeys'?.158:.10,.058);
}

function haloTexture(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  const glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,'rgba(255,241,180,.95)');
  glow.addColorStop(.27,'rgba(255,196,101,.62)');
  glow.addColorStop(.65,'rgba(255,150,64,.15)');
  glow.addColorStop(1,'rgba(255,145,60,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,32,32);
  return new CanvasTexture(canvas);
}

function lantern(p,x,y,z,glass,size=1) {
  const g=group(p,x,y,z);
  g.scale.setScalar(size);
  block(g,'#825137',0,.61,0,.09,1.22,.09);
  model(g,tubeGeo,'#703e32',0,1.73,0,.235,.06,.235);
  model(g,tubeGeo,'#823e31',0,1.22,0,.212,.085,.212);
  ball(g,glass,0,1.47,0,.229,.276,.221,false);
  for(let j=0;j<6;j++){
    const a=j*1.047;
    block(g,'#b75a36',Math.cos(a)*.218,1.47,Math.sin(a)*.218,.022,.39,.022,false);
  }
  return g;
}

export function createValley(canvas, app) {
  const { crops, villagers, grid, plotRect, festivalToday, villagerState } = app;
  const scene=new Scene(), view=new PerspectiveCamera(36,1,.1,165);
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const gl=renderer.getContext();
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const device=gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  const software=/swiftshader|llvmpipe|software/i.test(device);
  renderer.setClearColor(0x000000,0);
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  scene.fog=new FogExp2('#e8b694',.019);
  const sky=new HemisphereLight('#fff0d7','#8b7054',2.05);
  const sun=new DirectionalLight('#ffcf8c',3.0);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-27,right:24,top:24,bottom:-23,near:1,far:76});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.035;
  sun.shadow.bias=-.00017;
  sun.target.position.set(-1,0,0);
  scene.add(sky,sun,sun.target);
  const estateLight=new PointLight('#ffad59',0,13,1.65);
  estateLight.position.set(-10.4,2.8,-3.7);
  scene.add(estateLight);
  const coveLight=new PointLight('#ffae64',0,14,1.74);
  coveLight.position.set(-5.5,1.95,8.8);
  scene.add(coveLight);
  const millLight=new PointLight('#ffb27b',0,11,1.7);
  millLight.position.set(7.0,4.4,-9.4);
  scene.add(millLight);

  const windowGlow=new MeshBasicMaterial({color:'#e8b26a'});
  const lampGlow=new MeshBasicMaterial({color:'#ffcf76',toneMapped:false});
  const glowMap=haloTexture();
  const softLamp=new SpriteMaterial({map:glowMap,color:'#ffa355',opacity:.88,depthWrite:false,blending:AdditiveBlending,toneMapped:false});
  const latestLamp=(x,y,z,size)=>{
    const lamp=new Sprite(softLamp);
    lamp.position.set(x,y,z);lamp.scale.set(size,size,1);objects.add(lamp);
  };
  const warm=new MeshBasicMaterial({color:'#efc879',transparent:true,opacity:.76,depthWrite:false});
  const frost=new MeshBasicMaterial({color:'#8bc9c2',transparent:true,opacity:.7,depthWrite:false});
  const fishMat=new MeshBasicMaterial({color:'#e9f6d7',transparent:true,opacity:.76,depthWrite:false,side:DoubleSide});
  const cursorMat=new MeshBasicMaterial({color:'#f7e2a6',transparent:true,opacity:.95,depthWrite:false,side:DoubleSide});
  const {mat:water,clock}=waterMaterial('#3d9893');
  const {mat:fall,clock:fallClock}=waterMaterial('#81beba');
  const backdrop=group(scene), field=group(scene), plotModels=group(scene), objects=group(scene);

  // ---- v37 fine modelling pass (build session, authored) ----
  // A denser, more hand-placed valley: market stalls, drying racks,
  // stone lanterns, flower borders, crates and barrels, signposts,
  // bird houses, hay bales, laundry lines, a greenhouse, a well,
  // stepping-stone paths, mushroom rings and festival bunting.
  // Everything is placed from the tables below so the scene reads
  // as a lived-in farm at thumbnail size, not an empty diorama.
  const detail=group(scene);
  const woodDark='#5d3d20', woodMid='#8b563b', woodPale='#c7a367';
  const cream='#f3e6c8', terracotta='#b85c38', sage='#7d9b6a';
  const brass='#c9973f', iron='#4a4a52', rope='#b9a888';

  function crate(x,z,ry,fill){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    block(g,woodMid,0,.26,0,.72,.52,.72);
    block(g,woodDark,0,.52,0,.78,.07,.78);
    block(g,woodDark,0,.05,0,.78,.07,.78);
    for(const s of [-1,1]){
      block(g,woodDark,s*.36,.26,0,.06,.5,.74);
      block(g,woodDark,0,.26,s*.36,.74,.5,.06);
    }
    if(fill) for(let i=0;i<5;i++)
      ball(g,fill,-.2+(i%3)*.2,.6,-.14+Math.floor(i/3)*.28,.13,.12,.13);
    return g;
  }
  function barrel(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    model(g,taperGeo,woodMid,0,.42,0,.34,.84,.34);
    model(g,tubeGeo,iron,0,.68,0,.355,.06,.355);
    model(g,tubeGeo,iron,0,.2,0,.345,.06,.345);
    model(g,tubeGeo,woodPale,0,.85,0,.3,.04,.3);
    return g;
  }
  function stoneLantern(x,z,h){
    const g=group(detail,x,0,z);
    block(g,'#8a8578',0,.09,0,.42,.18,.42);
    model(g,tubeGeo,'#9b9587',0,h*.42,0,.11,h*.62,.11);
    block(g,'#a8a294',0,h*.78,0,.4,.09,.4);
    block(g,'#ffcf76',0,h*.92,0,.26,.2,.26);
    model(g,coneGeo,'#7d786c',0,h*1.12,0,.36,.26,.36);
    ball(g,'#6d685c',0,h*1.3,0,.07,.07,.07);
    return g;
  }
  function signpost(x,z,ry,boards){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    model(g,tubeGeo,woodDark,0,.85,0,.07,1.7,.07);
    boards.forEach((b,i)=>{
      const y=1.55-i*.34;
      block(g,woodPale,b[1]*.34,y,0,.78,.24,.05);
      block(g,woodDark,b[1]*.34,y,.035,.6,.05,.02);
      ball(g,brass,b[1]*.66,y,0,.045,.045,.045);
    });
    ball(g,terracotta,0,1.78,0,.09,.09,.09);
    return g;
  }
  function marketStall(x,z,ry,awning,goods){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const sx of [-1,1]) for(const sz of [-1,1])
      model(g,tubeGeo,woodDark,sx*1.05,1.05,sz*.62,.06,2.1,.06);
    block(g,woodMid,0,.78,0,2.3,.1,1.35);
    block(g,woodDark,0,.4,.6,2.3,.68,.08);
    for(let i=0;i<6;i++)
      block(g,i%2?cream:awning,-1.05+i*.42,2.28,.08,.42,.06,1.7)
        .rotation.x=.32;
    goods.forEach((c,i)=>{
      const gx=-.85+(i%4)*.56, gz=i<4?-.28:.3;
      block(g,woodPale,gx,.9,gz,.44,.14,.44);
      for(let j=0;j<4;j++)
        ball(g,c,gx-.1+(j%2)*.2,1.04,gz-.1+Math.floor(j/2)*.2,.1,.1,.1);
    });
    model(g,tubeGeo,brass,0,2.62,0,.03,.5,.03);
    model(g,coneGeo,awning,.16,2.78,0,.3,.34,.05).rotation.z=-1.2;
    return g;
  }
  function dryingRack(x,z,ry,clothes){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const s of [-1,1]){
      model(g,tubeGeo,woodDark,s*1.15,.8,0,.055,1.6,.055);
      block(g,woodDark,s*1.15,.05,0,.4,.08,.4);
    }
    beam(g,rope,new Vector3(-1.15,1.55,0),new Vector3(1.15,1.5,0),.025,tubeGeo,false);
    clothes.forEach((c,i)=>{
      const cx=-.85+i*.55;
      block(g,c,cx,1.18,0,.44,.66,.03);
      block(g,'#ffffff',cx-.14,1.53,0,.05,.09,.05);
      block(g,'#ffffff',cx+.14,1.53,0,.05,.09,.05);
    });
    return g;
  }
  function hayBale(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    const bale=model(g,tubeGeo,'#dfbc62',0,.46,0,.46,.92,.46);
    bale.rotation.z=Math.PI/2;
    for(const s of [-.28,0,.28]){
      const band=model(g,tubeGeo,'#b98d3e',s,.46,0,.475,.05,.475);
      band.rotation.z=Math.PI/2;
    }
    return g;
  }
  function birdHouse(x,z,ry,paint){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    model(g,tubeGeo,woodDark,0,.9,0,.06,1.8,.06);
    block(g,paint,0,2.05,0,.52,.62,.52);
    model(g,coneGeo,terracotta,0,2.55,0,.46,.4,.46);
    ball(g,'#2b2118',0,2.14,.27,.09,.09,.04);
    model(g,tubeGeo,woodPale,0,1.92,.34,.03,.3,.03).rotation.x=Math.PI/2;
    return g;
  }
  function flowerBorder(x0,z0,x1,z1,n,cols){
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t+range(i*3+1,-.14,.14);
      const z=z0+(z1-z0)*t+range(i*5+2,-.14,.14);
      model(detail,tubeGeo,sage,x,.17,z,.03,.34,.03,false);
      ball(detail,cols[i%cols.length],x,.4,z,.11,.1,.11,false);
      ball(detail,'#fff3cf',x,.47,z,.05,.045,.05,false);
      ball(detail,'#5b7545',x+.09,.2,z+.05,.09,.05,.06,false);
    }
  }
  function steppingPath(x0,z0,x1,z1,n){
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t+range(i*7+3,-.2,.2);
      const z=z0+(z1-z0)*t+range(i*11+4,-.2,.2);
      const s=model(detail,discGeo,i%2?'#a8a294':'#948c77',x,.035,z,.42,.05,.34,false);
      s.rotation.y=hash(i*13)*3.14;
    }
  }
  function mushroomRing(x,z,r,n){
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2, mx=x+Math.cos(a)*r, mz=z+Math.sin(a)*r;
      model(detail,tubeGeo,'#f3e6c8',mx,.1,mz,.05,.2,.05,false);
      model(detail,coneGeo,i%3?'#c9552e':'#e8c15a',mx,.26,mz,.16,.16,.16,false);
      ball(detail,'#ffffff',mx+.05,.33,mz,.035,.03,.035,false);
    }
  }
  function bunting(x0,y0,z0,x1,y1,z1,cols){
    const a=new Vector3(x0,y0,z0), b=new Vector3(x1,y1,z1);
    beam(detail,rope,a,b,.02,tubeGeo,false);
    for(let i=1;i<10;i++){
      const t=i/10, p=a.clone().lerp(b,t);
      p.y-=Math.sin(t*Math.PI)*.34;
      const flag=model(detail,coneGeo,cols[i%cols.length],p.x,p.y-.17,p.z,.15,.34,.03,false);
      flag.rotation.x=Math.PI;
    }
  }
  function greenhouse(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    block(g,'#8a8578',0,.18,0,3.1,.36,2.2);
    const glass=new MeshBasicMaterial({color:'#bfe3dd',transparent:true,opacity:.42,depthWrite:false});
    const walls=model(g,boxGeo,glass,0,1.25,0,3,1.8,2.1,false);
    walls.castShadow=false;
    const roof=model(g,coneGeo,glass,0,2.62,0,2.05,1,1.5,false);
    roof.rotation.y=Math.PI/4; roof.castShadow=false;
    for(const sx of [-1.5,-.75,0,.75,1.5]){
      block(g,'#e8e2d2',sx,1.25,1.06,.07,1.8,.07);
      block(g,'#e8e2d2',sx,1.25,-1.06,.07,1.8,.07);
    }
    block(g,'#e8e2d2',0,2.16,1.06,3.05,.08,.08);
    block(g,'#e8e2d2',0,2.16,-1.06,3.05,.08,.08);
    block(g,woodDark,0,.95,1.08,.66,1.5,.06);
    ball(g,brass,.22,.95,1.13,.05,.05,.05);
    for(let i=0;i<6;i++){
      const px=-1.15+(i%3)*1.15, pz=i<3?-.5:.45;
      model(g,taperGeo,terracotta,px,.55,pz,.2,.34,.2);
      ball(g,i%2?'#4d894c':'#72a650',px,1.02,pz,.3,.36,.3);
      ball(g,'#e23b2e',px+.16,1.12,pz+.1,.07,.07,.07);
      ball(g,'#e8c15a',px-.15,.94,pz-.08,.06,.06,.06);
    }
    return g;
  }
  function well(x,z){
    const g=group(detail,x,0,z);
    model(g,tubeGeo,'#8a8578',0,.42,0,.72,.84,.72);
    model(g,tubeGeo,'#3d6e8a',0,.8,0,.6,.06,.6);
    for(const s of [-1,1]) model(g,tubeGeo,woodDark,s*.78,1.05,0,.07,2.1,.07);
    const roof=model(g,coneGeo,terracotta,0,2.42,0,1.05,.62,1.05);
    roof.rotation.y=Math.PI/4;
    const axle=model(g,tubeGeo,woodMid,0,1.78,0,.09,1.5,.09);
    axle.rotation.z=Math.PI/2;
    beam(g,rope,new Vector3(0,1.78,0),new Vector3(0,1.18,0),.025,tubeGeo,false);
    model(g,taperGeo,woodMid,0,1.02,0,.2,.32,.2);
    model(g,tubeGeo,'#6db8cf',0,1.16,0,.17,.04,.17);
    for(let i=0;i<8;i++){
      const a=i/8*Math.PI*2;
      pebble(g,'#a8a294',Math.cos(a)*.86,.09,Math.sin(a)*.86,.17,.12,.15);
    }
    return g;
  }
  function scarecrow(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    model(g,tubeGeo,woodDark,0,1,0,.06,2,.06);
    const arms=model(g,tubeGeo,woodDark,0,1.52,0,.05,1.7,.05);
    arms.rotation.z=Math.PI/2-.14;
    block(g,'#7a8ab5',0,1.28,0,.56,.78,.3);
    block(g,'#a8542c',0,.86,0,.5,.34,.28);
    ball(g,'#e8d9a8',0,1.92,0,.27,.3,.27);
    model(g,tubeGeo,'#dfbc62',0,2.14,0,.44,.07,.44);
    model(g,taperGeo,'#dfbc62',0,2.3,0,.27,.26,.27);
    for(const s of [-1,1]){
      ball(g,'#dfbc62',s*.86,1.58-s*.1,0,.14,.2,.14);
      model(g,coneGeo,'#c9a44a',s*.3,.42,0,.13,.5,.13);
    }
    ball(g,'#2b2118',-.09,1.96,.25,.035,.045,.03);
    ball(g,'#2b2118',.09,1.96,.25,.035,.045,.03);
    return g;
  }
  function bench(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(let i=0;i<3;i++) block(g,woodMid,0,.52,-.2+i*.2,1.7,.07,.16);
    for(let i=0;i<2;i++) block(g,woodMid,0,.86+i*.26,-.34,1.7,.14,.06);
    for(const s of [-1,1]){
      block(g,iron,s*.72,.26,.16,.09,.52,.09);
      block(g,iron,s*.72,.26,-.24,.09,.52,.09);
      block(g,iron,s*.72,.78,-.34,.09,.62,.09);
    }
    return g;
  }
  function lampPost(x,z){
    const g=group(detail,x,0,z);
    model(g,taperGeo,iron,0,1.35,0,.09,2.7,.09);
    model(g,tubeGeo,iron,0,.16,0,.24,.32,.24);
    block(g,'#ffcf76',0,2.86,0,.34,.42,.34);
    model(g,coneGeo,iron,0,3.22,0,.34,.3,.34);
    ball(g,brass,0,3.42,0,.06,.06,.06);
    return g;
  }
  function cart(x,z,ry,load){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    block(g,woodMid,0,.72,0,1.9,.12,1.05);
    for(const s of [-1,1]){
      block(g,woodDark,0,.98,s*.5,1.9,.42,.07);
      block(g,woodDark,s*.92,.98,0,.07,.42,1.05);
      const wheel=model(g,tubeGeo,woodDark,s*.55,.46,.58,.46,.09,.46);
      wheel.rotation.x=Math.PI/2;
      const hub=model(g,tubeGeo,brass,s*.55,.46,.64,.1,.06,.1);
      hub.rotation.x=Math.PI/2;
      beam(g,woodDark,new Vector3(-.9,.68,s*.34),new Vector3(-1.85,.28,s*.42),.05,tubeGeo);
    }
    load.forEach((c,i)=>ball(g,c,-.6+(i%3)*.6,1.05,-.24+Math.floor(i/3)*.48,.3,.26,.3));
    return g;
  }
  function beehiveStack(x,z,n){
    const g=group(detail,x,0,z);
    block(g,woodDark,0,.14,0,.86,.28,.86);
    for(let i=0;i<n;i++){
      block(g,i%2?'#f2d07a':'#e8c15a',0,.48+i*.42,0,.78,.4,.78);
      block(g,woodDark,0,.48+i*.42,.4,.3,.07,.03);
    }
    model(g,coneGeo,terracotta,0,.62+n*.42,0,.62,.36,.62);
    return g;
  }
  function woodPile(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    const rows=[[4,0],[3,.34],[2,.66]];
    rows.forEach(([count,y],r)=>{
      for(let i=0;i<count;i++){
        const log=model(g,tubeGeo,r%2?woodMid:woodDark,-.55+i*.37+(r*.18),.2+y,0,.17,1.15,.17);
        log.rotation.x=Math.PI/2;
        const end=model(g,tubeGeo,'#e8d9a8',-.55+i*.37+(r*.18),.2+y,.59,.15,.03,.15);
        end.rotation.x=Math.PI/2;
      }
    });
    return g;
  }
  function compostBins(x,z){
    const g=group(detail,x,0,z);
    for(let b=0;b<3;b++){
      const bx=-1.05+b*1.05;
      for(let i=0;i<4;i++) block(g,woodMid,bx,.24+i*.3,.42,.95,.2,.06);
      for(const s of [-1,1]) block(g,woodDark,bx+s*.46,.55,0,.07,1.1,.9);
      ball(g,b===1?'#5d4630':'#6c8147',bx,1.12,0,.42,.2,.38);
    }
    return g;
  }
  function rainBarrel(x,z){
    const g=group(detail,x,0,z);
    barrel(x,z,.4);
    const pipe=model(g,tubeGeo,'#8a97a3',.42,1.5,0,.07,1.5,.07);
    pipe.rotation.z=.5;
    model(g,tubeGeo,'#6db8cf',0,.9,0,.3,.04,.3);
    return g;
  }
  function trellis(x,z,ry,vine){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const s of [-1,1]) model(g,tubeGeo,woodDark,s*.95,1.1,0,.06,2.2,.06);
    for(let i=0;i<4;i++) block(g,woodPale,0,.45+i*.5,0,1.95,.06,.05);
    for(let i=0;i<14;i++){
      const vx=-.85+hash(i*3+x)*1.7, vy=.5+hash(i*5+z)*1.6;
      ball(g,vine,vx,vy,.09,.17,.2,.1,false);
      if(i%3===0) ball(g,'#8e6ad9',vx+.1,vy-.16,.14,.07,.1,.07,false);
    }
    return g;
  }
  function coldFrame(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    block(g,woodMid,0,.3,0,1.7,.6,1.05);
    const lid=model(g,boxGeo,new MeshBasicMaterial({
      color:'#cfe8e2',transparent:true,opacity:.45,depthWrite:false}),
      0,.72,0,1.74,.06,1.1,false);
    lid.rotation.x=-.18; lid.castShadow=false;
    for(let i=0;i<6;i++)
      ball(g,'#72a650',-.62+(i%3)*.62,.68,-.24+Math.floor(i/3)*.48,.17,.14,.17,false);
    return g;
  }
  function toolRack(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const s of [-1,1]) model(g,tubeGeo,woodDark,s*.8,.85,0,.06,1.7,.06);
    block(g,woodMid,0,1.55,0,1.75,.09,.09);
    const tools=['#c9552e','#7d9b6a','#c9973f','#7a8ab5','#a8542c'];
    tools.forEach((c,i)=>{
      const tx=-.62+i*.31;
      model(g,tubeGeo,woodPale,tx,.95,.08,.035,1.15,.035);
      block(g,c,tx,1.62,.08,.16,.24,.05);
    });
    return g;
  }
  function picnicSet(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    block(g,woodPale,0,.78,0,1.9,.09,1.05);
    for(const s of [-1,1]){
      block(g,woodMid,0,.48,s*.82,1.9,.08,.34);
      block(g,woodDark,s*.72,.4,0,.1,.8,.95);
    }
    block(g,'#c9552e',-.4,.86,0,.62,.03,.62);
    ball(g,'#e8c15a',-.4,.95,0,.14,.1,.14);
    model(g,taperGeo,terracotta,.45,.92,.2,.11,.2,.11);
    ball(g,'#e89c9a',.45,1.1,.2,.13,.13,.13);
    return g;
  }
  function swingSet(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const s of [-1,1]){
      beam(g,woodDark,new Vector3(s*1.25,0,-.55),new Vector3(s*1.25,2.2,0),.06,tubeGeo);
      beam(g,woodDark,new Vector3(s*1.25,0,.55),new Vector3(s*1.25,2.2,0),.06,tubeGeo);
    }
    const bar=model(g,tubeGeo,woodMid,0,2.2,0,.06,2.7,.06);
    bar.rotation.z=Math.PI/2;
    for(const sx of [-.55,.55]){
      for(const s of [-1,1])
        beam(g,rope,new Vector3(sx+s*.24,2.18,0),new Vector3(sx+s*.24,1.02,0),.02,tubeGeo,false);
      block(g,woodPale,sx,.98,0,.62,.07,.34);
    }
    return g;
  }
  function duckHouse(x,z,ry){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const sx of [-1,1]) for(const sz of [-1,1])
      model(g,tubeGeo,woodDark,sx*.5,.3,sz*.42,.06,.6,.06);
    block(g,'#e8dcc0',0,.95,0,1.25,.72,1.05);
    const roof=model(g,coneGeo,terracotta,0,1.62,0,.95,.55,.95);
    roof.rotation.y=Math.PI/4;
    ball(g,'#2b2118',0,.98,.54,.17,.2,.04);
    const ramp=block(g,woodPale,0,.42,.85,.5,.06,1);
    ramp.rotation.x=.62;
    return g;
  }
  function irrigationLine(x0,z0,x1,z1,n){
    beam(detail,'#8a97a3',new Vector3(x0,.32,z0),new Vector3(x1,.32,z1),.055,tubeGeo);
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
      model(detail,tubeGeo,brass,x,.52,z,.045,.42,.045,false);
      model(detail,coneGeo,'#6db8cf',x,.8,z,.17,.2,.17,false);
    }
  }
  function fenceRun(x0,z0,x1,z1,n,paint){
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
      block(detail,paint,x,.42,z,.13,.84,.06);
      model(detail,coneGeo,paint,x,.92,z,.1,.18,.06,false);
    }
    beam(detail,paint,new Vector3(x0,.62,z0),new Vector3(x1,.62,z1),.045,boxGeo,false);
    beam(detail,paint,new Vector3(x0,.3,z0),new Vector3(x1,.3,z1),.045,boxGeo,false);
  }
  function rockCluster(x,z,n,seed){
    for(let i=0;i<n;i++){
      const a=hash(seed+i*3)*6.28, r=hash(seed+i*7)*.85;
      pebble(detail,stones[i%stones.length],
        x+Math.cos(a)*r,.16+hash(seed+i)*.2,z+Math.sin(a)*r,
        .24+hash(seed+i*11)*.34,.2+hash(seed+i*13)*.28,.24+hash(seed+i*17)*.3);
    }
    ball(detail,'#6c8147',x,.34,z,.3,.14,.26,false);
  }
  function shrub(x,z,s,cols){
    model(detail,tubeGeo,woodDark,x,.3*s,z,.07*s,.6*s,.07*s,false);
    for(let i=0;i<5;i++){
      const a=i/5*6.28;
      ball(detail,cols[i%cols.length],
        x+Math.cos(a)*.34*s,(.72+hash(i+x)*.3)*s,z+Math.sin(a)*.34*s,
        .42*s,.4*s,.42*s,false);
    }
    ball(detail,cols[0],x,1.08*s,z,.5*s,.46*s,.5*s,false);
  }
  function pineTree(x,z,s){
    model(detail,tubeGeo,woodDark,x,.7*s,z,.14*s,1.4*s,.14*s);
    const tiers=[[1.05,1.55],[.82,2.35],[.56,3.1],[.32,3.78]];
    tiers.forEach(([r,y],i)=>
      model(detail,coneGeo,i%2?'#3b7259':'#2f6249',x,y*s,z,r*s,1.25*s,r*s));
    ball(detail,'#c9552e',x+.4*s,1.9*s,z+.3*s,.09*s,.11*s,.09*s,false);
    ball(detail,'#e8c15a',x-.36*s,2.6*s,z+.22*s,.08*s,.1*s,.08*s,false);
  }
  function blossomTree(x,z,s,cols){
    model(detail,tubeGeo,'#5d4030',x,.85*s,z,.17*s,1.7*s,.17*s);
    beam(detail,'#5d4030',new Vector3(x,1.35*s,z),
      new Vector3(x+.75*s,2.1*s,z+.25*s),.09*s,tubeGeo);
    beam(detail,'#5d4030',new Vector3(x,1.5*s,z),
      new Vector3(x-.7*s,2.25*s,z-.2*s),.08*s,tubeGeo);
    const puffs=[[0,2.65,0,.95],[.8,2.35,.3,.66],[-.75,2.5,-.25,.7],
      [.3,3.05,-.35,.62],[-.35,3.1,.35,.58],[0,2.25,.65,.55]];
    puffs.forEach(([dx,y,dz,r],i)=>
      ball(detail,cols[i%cols.length],x+dx*s,y*s,z+dz*s,r*s,r*.82*s,r*s));
  }
  function sunDial(x,z){
    const g=group(detail,x,0,z);
    model(g,taperGeo,'#a8a294',0,.45,0,.3,.9,.3);
    model(g,tubeGeo,'#c9c2b2',0,.94,0,.52,.08,.52);
    for(let i=0;i<12;i++){
      const a=i/12*6.28;
      ball(g,brass,Math.cos(a)*.42,1,Math.sin(a)*.42,.035,.03,.035,false);
    }
    const gnomon=block(g,brass,0,1.14,0,.05,.34,.4);
    gnomon.rotation.x=-.6;
    return g;
  }
  function archway(x,z,ry,vine){
    const g=group(detail,x,0,z); g.rotation.y=ry;
    for(const s of [-1,1]){
      model(g,tubeGeo,woodDark,s*1.05,1.25,0,.09,2.5,.09);
      ball(g,terracotta,s*1.05,2.58,0,.13,.13,.13);
    }
    beam(g,woodDark,new Vector3(-1.05,2.5,0),new Vector3(0,2.95,0),.07,tubeGeo);
    beam(g,woodDark,new Vector3(1.05,2.5,0),new Vector3(0,2.95,0),.07,tubeGeo);
    for(let i=0;i<16;i++){
      const t=i/15, ax=-1.05+t*2.1, ay=2.5+Math.sin(t*Math.PI)*.45;
      ball(g,vine,ax,ay,.12,.19,.17,.14,false);
      if(i%3===0) ball(g,'#e89c9a',ax,ay-.18,.2,.08,.08,.08,false);
    }
    return g;
  }
  function pumpkinPatch(x,z,n){
    for(let i=0;i<n;i++){
      const px=x+range(i*3+21,-1.3,1.3), pz=z+range(i*5+22,-.9,.9);
      ball(detail,'#5b7545',px,.14,pz,.5,.16,.44,false);
      ball(detail,i%4?'#e07b2a':'#f0e6d2',px,.26,pz,.3,.25,.3);
      model(detail,tubeGeo,'#4e6e3a',px,.52,pz,.045,.14,.045,false);
    }
  }
  function sunflowerRow(x0,z0,x1,z1,n){
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t, z=z0+(z1-z0)*t, h=1.5+hash(i*7+x)*.6;
      model(detail,tubeGeo,'#4e7d3a',x,h/2,z,.045,h,.045,false);
      ball(detail,'#5b8c46',x+.18,h*.45,z,.2,.09,.13,false);
      ball(detail,'#5b8c46',x-.18,h*.62,z,.2,.09,.13,false);
      const head=model(detail,tubeGeo,'#f2b63c',x,h+.12,z+.06,.3,.09,.3,false);
      head.rotation.x=1.15;
      const face=model(detail,tubeGeo,'#6d4a26',x,h+.16,z+.12,.19,.1,.19,false);
      face.rotation.x=1.15;
    }
  }
  function lavenderRow(x0,z0,x1,z1,n){
    for(let i=0;i<n;i++){
      const t=n===1?0:i/(n-1);
      const x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
      ball(detail,'#7d9b6a',x,.24,z,.34,.26,.34,false);
      for(let j=0;j<5;j++){
        const a=j/5*6.28;
        model(detail,tubeGeo,'#8e7cc9',
          x+Math.cos(a)*.17,.52,z+Math.sin(a)*.17,.05,.34,.05,false);
      }
    }
  }
  function herbSpiral(x,z){
    const herbs=['#72a650','#8e7cc9','#e8c15a','#c9552e','#7d9b6a','#e89c9a'];
    for(let i=0;i<26;i++){
      const a=i*.62, r=.22+i*.075;
      const hx=x+Math.cos(a)*r, hz=z+Math.sin(a)*r;
      pebble(detail,stones[i%stones.length],hx,.09,hz,.15,.11,.14,false);
      ball(detail,herbs[i%herbs.length],hx,.3,hz,.17,.19,.17,false);
    }
    model(detail,taperGeo,terracotta,x,.3,z,.24,.5,.24);
    ball(detail,'#4d894c',x,.72,z,.32,.34,.32);
  }
  function fishPondRocks(x,z){
    for(let i=0;i<11;i++){
      const a=i/11*6.28;
      pebble(detail,stones[i%stones.length],
        x+Math.cos(a)*1.65,.18,z+Math.sin(a)*1.25,
        .34,.26,.3);
    }
    for(let i=0;i<5;i++){
      const a=i*1.35+.4;
      const rx=x+Math.cos(a)*1.35, rz=z+Math.sin(a)*1.02;
      model(detail,tubeGeo,'#6c8147',rx,.55,rz,.035,1.1,.035,false);
      model(detail,tubeGeo,'#8a5a34',rx,1.14,rz,.07,.3,.07,false);
    }
    ball(detail,'#7d9b6a',x-.5,.06,z+.3,.42,.05,.36,false);
    ball(detail,'#e89c9a',x-.5,.14,z+.3,.11,.09,.11,false);
    ball(detail,'#7d9b6a',x+.55,.06,z-.25,.36,.05,.3,false);
  }
  function clotheslineFlags(){
    bunting(-11.5,3.4,-6.5,-6.5,3.9,-8.6,['#c9552e','#e8c15a','#7d9b6a','#7a8ab5']);
    bunting(5.5,3.8,-9.5,10.5,3.3,-7.5,['#e89c9a','#f3e6c8','#c9552e','#e8c15a']);
    bunting(-12,3.1,4.5,-8,3.6,7.5,['#7a8ab5','#e8c15a','#c9552e','#7d9b6a']);
    bunting(7.5,3.5,6.5,11.5,3.1,4.8,['#e8c15a','#7d9b6a','#e89c9a','#f3e6c8']);
  }
  // ---- placement: the lived-in valley ----
  marketStall(-10.8,2.6,.5,'#c9552e',['#e23b2e','#e8c15a','#72a650','#8e6ad9','#f28c28','#e89c9a','#b03a5e','#7d9b6a']);
  marketStall(10.6,1.8,-.55,'#7a8ab5',['#f2b63c','#c9552e','#a8d88a','#e8dcc0','#8e7cc9','#e07b2a','#5db9e8','#e89c9a']);
  greenhouse(-11.2,-3.4,.28);
  well(-8.6,5.6);
  scarecrow(3.4,-5.2,-.3);
  scarecrow(-4.6,3.8,.4);
  dryingRack(-9.4,8.2,.35,['#f3e6c8','#c9552e','#7a8ab5','#e8c15a']);
  dryingRack(9.8,7.6,-.4,['#e89c9a','#7d9b6a','#f3e6c8','#8e7cc9']);
  picnicSet(8.9,5.2,-.5);
  swingSet(-11.6,6.4,.7);
  duckHouse(-6.2,8.6,.2);
  sunDial(6.4,8.4);
  archway(0,9.3,0,'#5b8c46');
  archway(-12.4,-.6,1.35,'#7d9b6a');
  trellis(11.8,-3.2,-.5,'#4d894c');
  trellis(-12.2,-6.8,.6,'#5b8c46');
  coldFrame(7.8,-6.4,-.25);
  coldFrame(-7.6,-7.4,.3);
  toolRack(-10.2,-6.2,.45);
  compostBins(11.4,4.6);
  woodPile(-11.8,-8.6,.3);
  rainBarrel(-9.8,-5.4);
  cart(6.8,3.4,-.7,['#e07b2a','#dfbc62','#e07b2a','#72a650','#dfbc62','#e23b2e']);
  cart(-6.8,-2.2,2.6,['#8e6ad9','#e8c15a','#c9552e','#a8d88a','#e89c9a','#f2b63c']);
  beehiveStack(12,-.8,3);
  beehiveStack(-12.6,3.4,2);
  bench(-5.4,7.8,.25);
  bench(5.8,6.9,-.35);
  bench(0.4,-8.9,0);
  lampPost(-7.2,1.6); lampPost(7.4,.8);
  lampPost(-3.2,8.8); lampPost(3.6,8.8);
  lampPost(-11,-1.4); lampPost(11.2,-5.6);
  stoneLantern(-4.4,-6.6,1.5); stoneLantern(4.8,-6.2,1.7);
  stoneLantern(-8.2,3.2,1.4); stoneLantern(8.6,3.6,1.55);
  signpost(-1.8,9.6,.2,[[0,1],[0,-1],[0,1]]);
  signpost(9.2,-8.2,-.6,[[0,-1],[0,1]]);
  signpost(-10.6,-9.2,.7,[[0,1],[0,-1]]);
  birdHouse(-6.6,-8.8,.4,'#c9552e');
  birdHouse(6.2,-9,.2,'#7a8ab5');
  birdHouse(12.2,6.8,-.7,'#e8c15a');
  birdHouse(-12.8,8.8,.9,'#7d9b6a');
  hayBale(9.6,-7.8,.4); hayBale(10.7,-6.9,1.2); hayBale(-9.2,-9.4,.8);
  crate(-9.6,4.4,.3,'#e23b2e'); crate(-8.8,4.9,-.2,'#e8c15a');
  crate(9.4,-4.6,.5,'#72a650'); crate(10.2,-3.9,.1,'#f28c28');
  crate(-3.8,-8.4,.2,'#8e6ad9'); crate(4.2,-8.5,-.3,'#e89c9a');
  barrel(-10.4,3.6,.2); barrel(-9.7,3.1,.9);
  barrel(10.8,-5.2,.4); barrel(11.5,-4.5,1.1);
  barrel(5.2,8.9,.6); barrel(-5.6,8.7,.3);
  pumpkinPatch(8.2,-8.6,9);
  pumpkinPatch(-8.4,-8.9,7);
  herbSpiral(-6.4,6.9);
  fishPondRocks(-6.2,8.6);
  mushroomRing(11.6,8.9,1.05,9);
  mushroomRing(-12.3,-4.9,.85,8);
  sunflowerRow(-7.5,-9.7,7.5,-9.7,13);
  lavenderRow(-12.6,-2.4,-12.6,2.4,9);
  lavenderRow(12.6,-2.2,12.6,2.6,9);
  flowerBorder(-12.4,9.6,-1.4,9.6,17,['#e89c9a','#e8c15a','#c9552e','#f3e6c8']);
  flowerBorder(1.4,9.6,12.4,9.6,17,['#8e7cc9','#e89c9a','#f2b63c','#ffffff']);
  flowerBorder(-12.8,-9.8,12.8,-9.8,25,['#c9552e','#e8c15a','#e89c9a','#7d9b6a']);
  steppingPath(-1.6,9.4,-8.4,5.8,8);
  steppingPath(1.6,9.4,8.8,5.4,8);
  steppingPath(0,-8.8,0,-4.2,6);
  steppingPath(-11,2.4,-6.6,-1.8,7);
  steppingPath(11,1.6,6.8,-2.4,7);
  irrigationLine(-6.5,-6.9,6.5,-6.9,9);
  irrigationLine(-6.5,4.9,6.5,4.9,9);
  fenceRun(-12.8,10.1,-1.6,10.1,15,'#f3e6c8');
  fenceRun(1.6,10.1,12.8,10.1,15,'#f3e6c8');
  fenceRun(-13.1,-10.2,13.1,-10.2,27,woodPale);
  rockCluster(-13,-7.6,7,31); rockCluster(13,-8.2,7,47);
  rockCluster(-13.2,5.8,6,59); rockCluster(13.2,6.2,6,71);
  rockCluster(0,10.6,5,83);
  shrub(-12.9,-.2,1.15,['#5b8c46','#72a650','#e89c9a']);
  shrub(12.9,.2,1.1,['#4d894c','#7d9b6a','#e8c15a']);
  shrub(-7.8,9.9,1,['#72a650','#5b8c46','#c9552e']);
  shrub(7.9,9.9,1.05,['#5b8c46','#8e7cc9','#72a650']);
  shrub(-13.1,-10,1.25,['#4d894c','#72a650','#e89c9a']);
  shrub(13.1,-10,1.2,['#72a650','#5b8c46','#f2b63c']);
  pineTree(-13.4,-5.4,1.15); pineTree(13.4,-6,1.25);
  pineTree(-13.6,1.8,.95); pineTree(13.6,2.2,1);
  pineTree(-9.8,-10.6,1.3); pineTree(9.9,-10.6,1.2);
  blossomTree(-12.7,7.9,1.05,['#e89c9a','#f2c4ce','#e8a7b8']);
  blossomTree(12.7,8.1,1,['#f2c4ce','#e89c9a','#ffffff']);
  blossomTree(-4.9,-10.4,.9,['#e8a7b8','#e89c9a','#f2c4ce']);
  blossomTree(5.1,-10.4,.95,['#ffffff','#f2c4ce','#e89c9a']);
  clotheslineFlags();
  // ---- end v37 fine modelling pass ----
  const targets=group(scene);
  const hits=[], plotHits=[], actorHits=[];
  let labels=[], critters=[], sails, farmer, cat, dog, tool, layers=[];
  let prevLand='',prevProps='',prevPlot='', frameNo=0, appliedLight='', season=0;
  let bearing=.46, goalBearing=.46, zoom=1, goalZoom=1, width=1,height=1;
  const projectPoint=new Vector3();
  const raycaster=new Raycaster(), pointer=new Vector2(), pickMaterial=new MeshBasicMaterial();
  const selected=group(scene);
  const band=model(selected,ringGeo,cursorMat,0,0,0,1,1,.71,false);
  band.renderOrder=5;
  selected.visible=false;
  const pondX=riverX(7.8), pondZ=7.8;
  const housePos=new Vector3(-10.15,.23,-5.65);
  const restPos=new Vector3(-10.4,.12,-3.29);
  const millPos=new Vector3(6.15,2.58,-10.1);
  const martaPos=new Vector3(10.5,.03,3.71);
  const peoplePos=[[-5.85,-6.2], [1.05,-6.48], [-9.1,8.83], [-8.6,-7.72], [4.95,8.55]];
  const foragePos=[[-9.8,-.67],[-2.3,-6.36],[9.8,-5.48],[9.6,7.98],[-9.32,6.32]];
  const spots={
    chickens:[-8.92,3.45], cows:[11.25,-2.14], sheep:[11.32,3.8], goats:[11.3,5.66], pigs:[-7.76,6.94],
    ducks:[pondX,pondZ], horses:[9.65,-7.70], rabbits:[-3.05,8.96], alpacas:[11.4,1.3], donkeys:[-9.03,4.9], turkeys:[-8.02,2.34],
  };

  function clear(collection){
    const shapes=new Set(), paints=new Set();
    collection.traverse((item)=>{
      if(item.isInstancedMesh)item.dispose();
      if(item.isMesh&&!sharedGeometry.has(item.geometry))shapes.add(item.geometry);
      if(item.material?.userData.ownedBySet)paints.add(item.material);
    });
    collection.clear();
    for(const geometry of shapes)geometry.dispose();
    for(const material of paints)material.dispose();
  }

  function groundAt(x,z, game) {
    const left=xFor(118), right=xFor(824), top=zFor(232), bottom=zFor(624), dims=grid(game);
    if(x>=left-.36&&x<=right+.36&&z>=top&&z<=bottom){
      const row=clamp(Math.floor((z-top)/(bottom-top)*dims.rows),0,dims.rows-1);
      return rise(row,dims.rows);
    }
    return Math.max(.02,ground(x,z)+.08);
  }

  function logical(x,y,game){
    const wx=xFor(x),wz=zFor(y);
    return new Vector3(wx,groundAt(wx,wz,game),wz);
  }

  function hit(list,id,index,x,y,z,w,h,d){
    const mesh=new Mesh(boxGeo,pickMaterial);
    mesh.visible=false;
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.userData={id,index};
    targets.add(mesh);
    list.push(mesh);
    return mesh;
  }

  function clearHits(list){
    for(const target of list)targets.remove(target);
    list.length=0;
  }

  function setBackdrop(game) {
    clear(backdrop);
    const p=palettes[game.season], snow=game.season===3;
    const set=new Group();
    terrain(set,p,game.season);
    ridge(set,-74,-4.0,18,snow?'#8cabbc':'#949280',31);
    ridge(set,-54,-3.3,15,snow?'#819cac':'#828f79',19);
    ridge(set,-40,-3.3,12,snow?'#6d8996':'#647e6a',13);
    ridge(set,-29,-2.7,9,snow?'#7b95a0':'#72825a',6);
    river(set,water);
    waterfall(set,fall,game.season);
    const landMark = privateMaterial(new MeshBasicMaterial({ color:'#a3d4bc', transparent:true, opacity:.37, depthWrite:false }));
    for(let i=0;i<76;i++){
      const z=range(i*31,-8,18), x=riverX(z)+range(i*19,-.94,.93)*riverWidth(z);
      const m=model(set,discGeo,landMark,x,waterY+.021,z,range(i,.09,.71),1,range(i*15,.012,.057),false);
      m.rotation.y=range(i,-.4,.4);
    }
    for(let i=0;i<91;i++){
      const z=range(i*13,-12,18), x=riverX(z)+(i%2?1:-1)*(riverWidth(z)+range(i*9,.03,.63));
      const m=pebble(set,sample(stones,i),x,Math.max(waterY,soilHeight(x,z))+.03,z,range(i,.14,.46),range(i+5,.10,.42),range(i+2,.19,.46));
      m.rotation.y=i*2.39;
      if(i%3===0)grass(set,x+range(i,-.35,.36),z+range(i*7,.06,.35),i,p,i%5===0,m.position.y+.13);
    }
    footbridge(set,riverX(1.25),1.25);
    path(set,[[-9.9,1.25],[-8,1.45],[-8.04,-1.45],[-9.55,-3.45]],1.48,p);
    path(set,[[-8.02,1.46],[-7.97,5.55],[-6.55,7.68],[-2.92,8.36],[2.95,8.23],[8.83,8.0],[10.22,6.31],[10.17,.75]],1.16,p);
    path(set,[[-9.55,-3.45],[-8.17,-7.2],[-5.85,-7.54],[-1.11,-7.8],[4.9,-8.0],[8.43,-8.37],[10.26,-6.19],[10.17,.75]],1.19,p);
    for(let i=0;i<31;i++){
      const x=range(i+19,-17.5,15.7),z=range(i*28,-18.7,-12.72);
      tree(set,x,.5+range(i*2,.0,1.05),z,range(i*7,.81,1.93),p,i,i%4?'pine':'broad');
    }
    for(let i=0;i<77;i++){
      const x=range(i*23,-66,63), z=range(i*25,-58,-19.2);
      tree(set,x,.14,z,range(i*9,.72,1.92),p,i,'pine');
    }
    const trees=[[-16.2,-6.4,1.46],[-17.5,-4.0,1.20],[-16.4,3.9,1.43],[-15.6,6.4,1.10],
      [-8.22,-10.38,1.17],[-6.71,-10.88,.91],[-3.8,-10.7,.97],[-.81,-10.9,1.18],
      [11.89,-10.7,1.38],[12.7,-8.1,1.13],[13.92,-2.47,1.15],[13.05,5.26,1.07],
      [-9.4,11,.95],[11.72,10.25,1.11],[13.4,9.8,1.18]];
    trees.forEach(([x,z,s],i)=>tree(set,x,ground(x,z),z,s,p,i+53,i%5===0?'pine':'broad'));
    for(let i=0;i<510;i++){
      const x=range(i*21,-19.6,15.3), z=range(i*13,-13,14.9);
      if((x>-7.5&&x<9.6&&z>-6.9&&z<7.3)||Math.abs(x-riverX(z))<riverWidth(z)+.45)continue;
      grass(set,x,z,i,p,!snow&&i%4===0);
      if(i%11===0)pebble(set,sample(stones,i),x,ground(x,z),z,.27,.17,.19);
    }
    const sign=group(set,-5.73,.02,8.56);
    block(sign,'#78513b',0,.53,0,.14,1.10,.16);
    block(sign,'#bd9262',0,1.05,0,.87,.29,.15).rotation.z=-.11;
    block(sign,'#73513d',0,1.05,.086,.58,.028,.018).rotation.z=-.11;
    model(sign,coneGeo,'#bd9262',.51,1.0,0,.157,.29,.088).rotation.z=-1.66;
    const bench=group(set,-7.55,.14,9.78);
    bench.rotation.y=.13;
    for(const side of [-1,1]){
      block(bench,'#6c5040',.56*side,.20,0,.12,.40,.45);
      block(bench,'#6c5040',.55*side,.45,-.20,.10,.81,.10);
    }
    for(let j=0;j<3;j++){
      block(bench,sample(timber,j+1),0,.41,(j-1)*.153,1.43,.087,.133);
      if(j<2)block(bench,sample(timber,j+1),0,.58+j*.146,-.235,1.43,.111,.075);
    }
    for(let i=0;i<48;i++){
      const x=range(i*13,-13.0,-5.4),z=range(i*17,9.05,13.6);
      if(Math.abs(x-riverX(z))>riverWidth(z)+.16)grass(set,x,z,215+i,p,!snow&&i%2===0);
    }
    for(let i=0;i<10;i++){
      const z=-9.8+hash(i*12)*3.1, x=millPos.x+range(i,-2.8,2.88);
      pebble(set,sample(stones,i+1),x,1.07,z,1.38,range(i*7,1.09,1.77),range(i*3,1.18,1.99));
      pebble(set,snow?'#d4e1df':sample(moss,i),x,2.27,z,1.29,.28,1.19);
    }
    cottage(set,housePos.x,housePos.y,housePos.z,1.045,windowGlow,'farm',snow);
    cottage(set,-4.49,.10,-8.53,.62,windowGlow,'village',snow).rotation.y=-.16;
    cottage(set,1.75,.17,-9.19,.62,windowGlow,'village',snow).rotation.y=.28;
    cottage(set,11.49,-.13,7.29,.53,windowGlow,'village',snow).rotation.y=.32;
    cottage(set,-8.72,.02,5.2,.51,windowGlow,'coop',snow).rotation.y=.23;
    const windmill = mill(set,millPos.x,millPos.y,millPos.z,windowGlow);
    sails=windmill.sails;
    // The sails are animated independently, so bake the mill tower only.
    sails.removeFromParent();
    fence(set,-8.22,2.17,-8.22,4.47,0,3);
    fence(set,-8.22,4.55,-9.94,4.55,0,3);
    fence(set,9.32,-4.06,9.32,6.94,0,12);
    fence(set,9.32,-4.05,12.64,-4.05,0,5);
    fence(set,9.3,6.95,12.37,6.95,0,4);
    fence(set,-5.55,9.15,4.6,9.15,0,12);
    for(let i=0;i<9;i++){
      const x=-5.25+i*1.26,z=9.35;
      if(!snow)grass(set,x,z,83+i,p,true,.04);
      if(i%3===1)pebble(set,sample(stones,i),x,-.13,z,.43,.31,.26);
    }
    const mail=group(set,restPos.x+.65,0,restPos.z+.18);
    block(mail,'#785640',0,.44,0,.13,1.02,.14);
    block(mail,'#668077',0,1.01,0,.51,.36,.37);
    model(mail,tubeGeo,'#88a08d',0,1.19,0,.22,.51,.22).rotation.z=Math.PI/2;
    block(mail,'#ad5637',.27,1.14,.02,.035,.24,.057);
    block(mail,'#ad5637',.28,1.24,.11,.035,.065,.17);
    batch(set,backdrop);
    backdrop.add(sails);
    renderer.shadowMap.needsUpdate=true;
  }

  function setField(game) {
    clear(field);
    const source=new Group();
    buildTerraces(source,game.season,grid(game));
    const a=source.userData.aqueduct;
    block(source,water,a.x,a.y,a.z,16.83,.035,.51,false);
    batch(source,field);
    renderer.shadowMap.needsUpdate=true;
  }

  function setPlots(game) {
    clear(plotModels);
    clearHits(plotHits);
    const source=new Group(), dims=grid(game);
    const snow=game.season===3;
    const rain=game.weather==='rain'||game.weather==='storm';
    game.plots.forEach((plot,i)=>{
      const r=plotRect(i), row=Math.floor(i/dims.columns);
      const x=xFor(r.x+r.w/2+2.5), z=zFor(r.y+r.h/2+1), h=rise(row,dims.rows);
      const w=(r.w-1)/44,d=(r.h-8)/35;
      const edge=snow?'#8d8980':'#826044';
      block(source,edge,x,h+.033,z,w+.025,.119,d+.024);
      const dirt=plot.tilled?(plot.watered||rain?'#5a3e32':'#8c573d'):(snow?'#a8b4a9':'#a39365');
      block(source,dirt,x,h+.11,z,w,.09,d,false);
      const line=plot.watered||rain?'#715044':'#a56b4c';
      for(let j=0;j<(plot.tilled?4:2);j++){
        const zz=z-d*(.33-j*.22);
        const dash=plot.tilled?line:(snow?'#bfcac0':'#b7a675');
        block(source,dash,x,h+.161,zz,w*.85,.025,.046,false).rotation.y=range(i+j,-.015,.015);
      }
      if(plot.crop) growCrop(source,crops[plot.crop],plot.stage,x,h+.17,z,w,d,i+53);
      if(plot.stage>=3 && plot.crop){
        const glow=plot.sparkle||plot.quality===2?'#ffdd78':'#edc681';
        const r3=plot.sparkle?.44:.17;
        model(source,ringGeo,glow,x+w*.33,h+.172,z+d*.32,r3,1,r3,false);
        if(plot.sparkle||plot.quality===2){
          pebble(source,lampGlow,x+w*.27,h+.44,z+d*.27,.067,.12,.067,false);
        }
      }
      if(game.sprinkler&&i%7===0){
        model(source,tubeGeo,'#677670',x+w*.39,h+.26,z-d*.34,.036,.3,.039);
        ball(source,'#92b2af',x+w*.39,h+.43,z-d*.34,.076,.043,.076);
      }
      hit(plotHits,'plot',i,x,h+.14,z,w+.045,.29,d+.06);
    });
    batch(source,plotModels);
    renderer.shadowMap.needsUpdate=true;
  }

  function setObjects(game){
    clear(objects);
    clearHits(hits);
    clearHits(actorHits);
    critters=[]; labels=[]; layers=[];
    const props=new Group(), palette=palettes[game.season];
    const addLabel=(id,index,point,title,kind='quest')=>labels.push({id,index,point,title,kind});
    hit(hits,'sleep',0,housePos.x,1.80,housePos.z,4.79,4.12,3.40);
    hit(hits,'mail',0,restPos.x+.65,.85,restPos.z+.18,.66,1.57,.59);
    if(game.letterQueue.length) addLabel('mail',0,new Vector3(restPos.x+.65,1.84,restPos.z+.18),'Letter','notice');
    hit(hits,'fish',0,pondX,-.45,pondZ,5.55,.22,5.52);

    for(let i=0;i<game.trees;i++){
      const x=-6.98+i*2.02,z=-9.30;
      const treeModel=tree(props,x,0,z,.85,palette,75+i,'broad',game.applesReady>0&&game.season!==3);
      treeModel.rotation.y=i*.73;
      hit(hits,'apples',i,x,1.20,z,1.84,2.49,1.74);
      if(i===0&&game.applesReady)addLabel('apples',0,new Vector3(x,2.95,z),String(game.applesReady),'produce');
    }
    for(let i=0;i<game.hives;i++){
      const x=3.98+i*1.25,z=-7.25+.17*(i%2),b=group(props,x,0,z);
      block(b,'#594735',0,.06,0,.79,.18,.73);
      for(let j=0;j<4;j++)block(b,sample(['#ad8249','#d7ac65','#bd9653','#e8b870'],j),0,.18+j*.119,0,.69,.102,.58);
      block(b,'#664931',0,.34,.308,.23,.045,.027);
      block(b,'#d7b37d',0,.69,0,.82,.15,.76).rotation.z=.06;
      hit(hits,'honey',i,x,.38,z,.87,.94,.86);
      if(i===0&&game.honeyReady)addLabel('honey',0,new Vector3(x,1.14,z),String(game.honeyReady),'produce');
      if(game.season!==3){
        for(let j=0;j<3;j++){
          const bee=ball(objects,'#ffce5e',x,.76,z,.040,.032,.050,false);
          layers.push({actor:bee,x,z,seed:i*3+j});
        }
      }
    }

    if(game.totalEarned>=500)block(props,'#a95739',housePos.x+.14,2.36,housePos.z+1.65,4.63,.113,.16);
    if(game.totalEarned>=1500){
      for(const off of [-1.46,1.47]){
        block(props,'#7e5338',housePos.x+off,1.14,housePos.z+1.75,.88,.22,.31);
        for(let i=0;i<5;i++)grass(props,housePos.x+off+(i-2)*.155,housePos.z+1.76,50+i,palette,true,1.23);
      }
    }
    if(game.totalEarned>=3000)block(props,'#88533a',housePos.x,2.09,housePos.z+1.68,1.09,.14,.13);
    if(game.totalEarned>=5000)for(let i=0;i<12;i++)ball(props,lampGlow,housePos.x-2.04+i*.37,2.27+Math.sin(i*.285)*.13,housePos.z+1.78,.055,.056,.055,false);

    if(game.scarecrow){
      const x=8.62,z=4.0,y=groundAt(x,z,game);
      model(props,tubeGeo,'#82583b',x,y+.65,z,.072,1.40,.072);
      block(props,'#bf744f',x,y+.84,z,1.03,.126,.115).rotation.z=-.16;
      ball(props,'#b98c55',x,y+1.23,z,.17,.20,.147);
      ball(props,'#dbc077',x,y+1.40,z,.29,.047,.26);
      ball(props,'#dcb772',x,y+1.46,z,.19,.12,.16);
      block(props,'#b2926a',x,y+.74,z,.35,.44,.18);
    }
    if(festivalToday()&&game.season===3){
      for(const [x,z,s] of [[-9.39,-3.15,1.22],[-8.25,1.28,1.08],[-13.9,1.57,1.08],[-8.09,6.9,1.15],
        [-5.68,8.92,1.13],[-1.43,8.92,.93],[3.4,8.92,1.07],[8.6,7.79,1.05],[9.22,4.82,.95],[9.29,1.1,1.16],
        [8.91,-4.21,.97],[5.5,-7.4,.83],[1.8,-7.42,.94],[-4.5,-7.28,.92],[-6.77,-4.6,.92]]){
        const l=lantern(props,x,0,z,lampGlow,s);
        ball(l,'#f4a751',0,1.53,0,.16,.17,.18,false);
        latestLamp(x,1.49*s,z+.04,1.41*s);
      }
      const stringPoint=(i)=>new Vector3(-7.45+i*1.18,5.12-.56*Math.sin(i*Math.PI/14),-4.8);
      for(const i of [0,14]){
        const peg=stringPoint(i);
        block(props,'#624e45',peg.x,peg.y/2,peg.z,.142,peg.y,.14);
        model(props,coneGeo,'#c29c7b',peg.x,peg.y+.085,peg.z,.105,.16,.105);
      }
      for(let i=0;i<=14;i++){
        const point=stringPoint(i);
        if(i>0)beam(props,'#624e45',stringPoint(i-1),point,.026,tubeGeo,false);
        const {x,y,z}=point;
        block(props,'#876146',x,y-.11,z,.034,.22,.033);
        ball(props,lampGlow,x,y-.31,z,.155,.20,.154,false);
        model(props,tubeGeo,'#8e4737',x,y-.49,z,.127,.061,.128,false);
        model(props,tubeGeo,'#8e4737',x,y-.12,z,.134,.061,.133,false);
        latestLamp(x,y-.31,z,1.34);
      }
    } else if(festivalToday()&&game.season>0){
      for(let i=0;i<22;i++){
        const x=-7.4+i*.74,z=-6.7,y=2.78-.67*Math.sin(i*Math.PI/21);
        if(i>0)beam(props,'#aa7952',new Vector3(x-.74,2.78-.67*Math.sin((i-1)*Math.PI/21),z),new Vector3(x,y,z),.018,tubeGeo,false);
        model(props,coneGeo,sample(['#d9aa60','#b96651','#4e8c83','#e4c989'],i),x,y-.16,z,.17,.36,.08,false).rotation.z=Math.PI;
      }
    }
    game.forage.forEach((item,i)=>{
      if(item.taken)return;
      const [x,z]=foragePos[i],y=groundAt(x,z,game);
      for(let j=0;j<4;j++){
        const xx=x+range(i*15+j,-.25,.25),zz=z+range(i*18+j,-.25,.24);
        model(props,taperGeo,'#ad966a',xx,y+.115,zz,.038,.24,.042);
        ball(props,i===4?'#e5d3ad':sample(['#a55132','#dda95b','#91ac63','#bb7d62'],i),xx,y+.247,zz,.14,.091,.123);
      }
      const halo=game.rabbits>0?.57+game.rabbits*.033:.51;
      model(props,ringGeo,frost,x,y+.04,z,halo,1,halo,false);
      hit(hits,'forage',i,x,y+.18,z,.95,.65,.94);
    });

    for(const [name,def] of Object.entries(animalDefs)){
      if(name==='cat'||name==='dog')continue;
      const [originX,originZ]=spots[name];
      for(let i=0;i<(game[name]||0);i++){
        const phase=i*2.04+originX*.19,x=originX+Math.sin(phase)*(i?1.12:0),z=originZ+Math.cos(phase)*(i?1.18:0);
        const actor=animal(objects,name,def);
        const target=def.keys?hit(actorHits,def.keys,i,x,.4,z,1.16*def.size,1.24*def.size,.98*def.size):null;
        critters.push({name,actor,target,x,z,phase});
      }
    }
    const mallard=animal(objects,'ducks',animalDefs.ducks);
    critters.push({name:'ducks',actor:mallard,target:hit(actorHits,'fish',0,0,0,0,.79,.65,.71),x:pondX-.73,z:pondZ+1.15,phase:2.71});
    if(game.chickens||game.turkeys)hit(hits,'eggs',0,-8.72,.55,5.22,1.53,1.24,1.32);
    if(game.woolReady+game.cheeseReady)hit(hits,'flock',0,11.5,.62,3.25,2.9,1.66,4.38);
    if(game.milkReady) addLabel('milk',0,new Vector3(11.25,1.96,-1.99),String(game.milkReady),'produce');
    if(game.eggsReady) addLabel('eggs',0,new Vector3(-8.86,1.44,3.48),String(game.eggsReady),'produce');
    if(game.woolReady+game.cheeseReady) addLabel('flock',0,new Vector3(11.32,1.65,3.8),String(game.woolReady+game.cheeseReady),'produce');

    villagers.forEach((v,i)=>{
      const [x,z]=peoplePos[i],y=groundAt(x,z,game);
      const actor=person(objects,v.coat,v.hat);
      actor.position.set(x,y,z);
      actor.rotation.y=.44+(i%3)*.34;
      hit(hits,'villager',i,x,y+.55,z,.72,1.23,.71);
      const state=villagerState(v.id),day=game.year*100+game.season*10+game.day;
      if(state.quest || state.doneDay!==day)addLabel('villager',i,new Vector3(x,y+1.49,z),state.quest?'?':'!','quest');
    });
    const marta=person(objects,'#8d575c','#d4a275');
    marta.position.copy(martaPos);marta.rotation.y=-.73;
    hit(hits,'marta',0,martaPos.x,.65,martaPos.z,.75,1.22,.72);
    if(game.neighbourDay!==game.year*100+game.season*10+game.day)addLabel('marta',0,martaPos.clone().add(new Vector3(0,1.49,0)),'!','quest');
    batch(props,objects);
    farmer=person(objects,'#587972','#dbab56',true);
    cat=animal(objects,'cat',animalDefs.cat);
    dog=game.dog?animal(objects,'dog',animalDefs.dog):null;
    critters.push({name:'cat',actor:cat,target:hit(actorHits,'cat',0,0,0,0,.91,.82,.84)});
    if(dog)critters.push({name:'dog',actor:dog,target:hit(actorHits,'dog',0,0,0,0,1.05,.87,.86)});
    tool=group(farmer,.40,.44,.12);
    const hoe=group(tool), seedBag=group(tool), bucket=group(tool), sickle=group(tool), feed=group(tool);
    block(hoe,'#9c6947',0,.14,0,.056,.82,.058);
    block(hoe,'#85938d',0,.55,0,.34,.096,.12);
    ball(seedBag,'#b69560',0,0,0,.15,.19,.108);
    ball(seedBag,'#ddbd79',0,.17,0,.083,.087,.075);
    block(seedBag,'#654631',0,.106,.019,.122,.039,.115);
    model(bucket,taperGeo,'#809da3',0,-.038,0,.14,.23,.13);
    beam(bucket,'#84999a',new Vector3(.067,-.04,.04),new Vector3(.24,.13,.055),.068,taperGeo);
    block(sickle,'#92593a',0,.08,0,.063,.33,.066);
    const tip=(j)=>new Vector3(.20*Math.sin(j*.29),.24+.22*(1-Math.cos(j*.29)),0);
    for(let i=0;i<7;i++)beam(sickle,'#b8c2b3',tip(i),tip(i+1),.075-i*.006);
    ball(feed,'#ad8065',0,.03,0,.151,.19,.116);
    block(feed,'#809668',0,.07,.11,.145,.097,.019);
    tool.userData.implements={hoe,seed:seedBag,water:bucket,harvest:sickle,fert:feed};
    renderer.shadowMap.needsUpdate=true;
  }

  const rings=Array.from({length:3},()=>model(scene,ringGeo,fishMat,pondX,waterY+.048,pondZ,1,1,1,false));
  const motes=new InstancedMesh(rockGeo,warm,130);
  const flakes=new InstancedMesh(rockGeo,new MeshBasicMaterial({color:'#f3f7ec',transparent:true,opacity:.70,depthWrite:false}),112);
  motes.instanceMatrix.setUsage(DynamicDrawUsage);flakes.instanceMatrix.setUsage(DynamicDrawUsage);
  motes.frustumCulled=false;flakes.frustumCulled=false;
  scene.add(motes,flakes);
  const smoke=Array.from({length:9},(_,i)=>ball(scene,
    new MeshBasicMaterial({color:'#e7e2d1',transparent:true,opacity:.20,depthWrite:false}),0,0,0,1,1,1,false));
  const speck=new Object3D(), birds=[];
  for(let i=0;i<6;i++){
    const bird=group(scene);
    const left=pebble(bird,'#60594b',-.18,0,0,.29,.04,.09,false);
    const right=pebble(bird,'#60594b',.18,0,0,.29,.04,.09,false);
    birds.push({bird,left,right});
  }

  function updateLights(game){
    const rain=game.weather==='rain'||game.weather==='storm', snow=game.season===3;
    const evening=game.season===3&&festivalToday()&&game.time>=17;
    const night=evening||game.time>19.8;
    const dusk=game.time>=15.1&&!night&&!rain;
    const sunrise=game.time<9&&!night&&!rain;
    const key=[rain,snow,night,dusk,sunrise,game.season].join('/');
    if(key===appliedLight)return;
    appliedLight=key;
    const colors=night?['#172648','#829cad','#9fb3c8']:rain?['#436773','#b7bda6','#9baead']:
      dusk?['#6b7583','#f9c48f','#ebc498']:sunrise?['#789caf','#f9dca6','#e7d9b8']:['#7fa5a8','#f6d7a0','#cccfb8'];
    canvas.parentElement.style.setProperty('--sky-high',colors[0]);
    canvas.parentElement.style.setProperty('--sky-low',colors[1]);
    canvas.parentElement.dataset.light=night?'night':rain?'rain':dusk?'gold':'day';
    scene.fog.color.set(colors[2]);scene.fog.density=night?.016:rain?.023:.011;
    sky.color.set(night?'#91aee6':rain?'#accbd4':'#ffeed0');
    sky.groundColor.set(night?'#778dac':rain?'#515d60':'#957554');
    sky.intensity=night?1.27:rain?1.79:1.46;
    sun.color.set(night?'#a2bce6':rain?'#d5e1da':dusk?'#ffc080':'#ffdca6');
    sun.intensity=night?1.08:rain?.70:dusk?3.34:2.56;
    sun.position.set(dusk?-25:-14,night?15:dusk?13:28,dusk?-11:9);
    windowGlow.color.set(night?'#ffdc8a':rain?'#e8bc79':'#d0a272');
    lampGlow.color.set(night?'#ffe2a0':'#f7d792');
    water.color.set(night?'#386a83':rain?'#457e85':'#409c91');
    fall.color.set(night?'#6897a9':rain?'#79a5a3':'#89c3ad');
    estateLight.intensity=night?52:rain?10:0;
    coveLight.intensity=night?55:0;
    millLight.intensity=night?45:0;
    renderer.shadowMap.needsUpdate=true;
  }

  function resize(){
    const bounds=canvas.getBoundingClientRect();
    if(bounds.width===width&&bounds.height===height)return;
    width=Math.max(1,bounds.width);height=Math.max(1,bounds.height);
    view.aspect=width/height;
    const density=Math.min(devicePixelRatio||1, software?1:width*height>1800000?1.25:1.5);
    renderer.setPixelRatio(density);
    renderer.setSize(width,height,false);
  }

  function positionCamera(dt){
    bearing+=(goalBearing-bearing)*Math.min(1,dt*6);
    zoom+=(goalZoom-zoom)*Math.min(1,dt*6);
    const narrow=clamp(1.11/view.aspect,.92,1.66), radius=34.9*narrow/zoom;
    const focus=new Vector3(-1.75,1.2,-.8);
    view.position.set(focus.x+Math.sin(bearing)*radius,focus.y+radius*.545,focus.z+Math.cos(bearing)*radius);
    view.fov=35.5;view.updateProjectionMatrix();
    view.lookAt(focus);view.updateMatrixWorld(true);
  }

  function update(game, time, dt){
    resize();
    positionCamera(dt);
    const landKey=[game.season,game.expand].join('/');
    if(landKey!==prevLand){
      if(game.season!==season||!prevLand){setBackdrop(game);season=game.season}
      setField(game);prevLand=landKey;
    }
    const propsKey=JSON.stringify([game.season,game.day,game.year,game.dog,game.trees,game.hives,game.applesReady,game.honeyReady,
      game.milkReady,game.eggsReady,game.woolReady,game.cheeseReady,game.scarecrow,game.letterQueue.length,
      game.forage,game.villagers,game.neighbourDay,[500,1500,3000,5000].filter((v)=>game.totalEarned>=v).length,
      Object.keys(animalDefs).map((id)=>game[id])]);
    if(propsKey!==prevProps){setObjects(game);prevProps=propsKey}
    const plotKey=[game.expand,game.season,game.weather,game.sprinkler,game.plots.map((p)=>[+p.tilled,p.crop,p.stage,+p.watered,p.quality,+p.sparkle].join('.')).join('/')].join('|');
    if(plotKey!==prevPlot){setPlots(game);prevPlot=plotKey}
    updateLights(game);
    clock.value=time;fallClock.value=time*2;
    sails.rotation.z=time*.34+.36;
    const location=logical(game.px,game.py,game);
    farmer.position.copy(location);
    farmer.position.y+=game.walk ? Math.abs(Math.sin(time*13))*.095 : Math.sin(time*2.7)*.024;
    farmer.rotation.y=(game.face??(game.dir>0?.80:-.64)) + (game.toolAnim>0?Math.sin(game.toolAnim*13)*.16:0);
    for(const [name,mesh] of Object.entries(tool.userData.implements))mesh.visible=name===game.tool;
    const swing=game.toolAnim>0?Math.sin(game.toolAnim*14):0;
    tool.rotation.z=(game.tool==='water'?.17:.57)+swing;
    tool.rotation.x=game.tool==='water'?swing*.85:0;
    for(const item of critters){
      const {name,actor,target,phase}=item;
      if(name==='cat'||name==='dog'){
        actor.position.copy(name==='cat'?logical(game.catX,game.catY,game):logical(game.dogX,game.dogY,game));
        actor.rotation.y=game.dir>0?-.17:Math.PI+.17;
      }else{
        const speed=name==='ducks'?.65:.39;
        const x=item.x+Math.sin(phase+time*speed)*.29,z=item.z+Math.cos(phase+time*speed)*.25;
        actor.position.set(x,name==='ducks'?waterY-.16:groundAt(x,z,game),z);
        actor.rotation.y=phase+Math.sin(time*.39+phase)*.62;
      }
      if(target){
        target.position.copy(actor.position);
        target.position.y+=target.scale.y*.32;
      }
    }
    for(const l of layers){
      l.actor.position.set(l.x+Math.sin(l.seed+time*3.2)*.44,
        .73+Math.cos(l.seed+time*2.85)*.24,l.z+Math.cos(l.seed+time*3.2)*.31);
    }
    rings.forEach((ring,i)=>{
      ring.visible=game.fishOn>0;
      if(ring.visible){
        const size=.44+((time*.71+i*.333)%1)*1.38;
        ring.scale.set(size,1,size*.71);
      }
    });
    motes.visible=game.season!==3&&game.weather!=='rain'&&game.weather!=='storm';
    flakes.visible=game.weather==='snow';
    const particles=flakes.visible?flakes:motes;
    if(particles.visible){
      for(let i=0;i<particles.count;i++){
        const x=range(i*3,-15.3,12.5),z=range(i*7,-13.9,11.8);
        const y=flakes.visible?((hash(i)*10-time*(.49+hash(i*8)*.66))%10+10)%10:
          range(i*5,.38,5.22)+Math.sin(time*.6+hash(i*34)*6)*.41;
        speck.position.set(x+Math.sin(time*.51+hash(i*12)*6)*.38,y,z+Math.sin(time*.23+i)*.34);
        speck.scale.setScalar(range(i*2,.021,flakes.visible?.072:.049));
        speck.updateMatrix();particles.setMatrixAt(i,speck.matrix);
      }
      particles.instanceMatrix.needsUpdate=true;
    }
    smoke.forEach((puff,i)=>{
      const age=(i/smoke.length+time*.19)%1;
      puff.position.set(housePos.x+.92+age*(game.weather==='windy'?3.3:1.46),housePos.y+4.84+age*1.49,housePos.z-.62-age*.31);
      puff.scale.set(.099+age*.39,.066+age*.28,.085+age*.34);
      puff.material.opacity=(1-age)*.19;
    });
    birds.forEach(({bird,left,right},i)=>{
      bird.visible=game.weather!=='rain'&&game.weather!=='storm'&&game.season!==3;
      bird.position.set(-31+(time*1.82+i*.86+26)%57,8.4+Math.sin(i*2.2)*.7+Math.sin(time*.51+i)*.21,-19-i*.63);
      left.rotation.z=Math.sin(time*5+i)*.65;right.rotation.z=-left.rotation.z;
    });
    scene.updateMatrixWorld();
    if(frameNo++%10===0&&game.walk)renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,view);
  }

  function project(point){
    projectPoint.copy(point).project(view);
    return {x:(projectPoint.x*.5+.5)*width,y:(.5-projectPoint.y*.5)*height,visible:projectPoint.z<1&&Math.abs(projectPoint.x)<1.07&&Math.abs(projectPoint.y)<1.05};
  }

  function aim(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    pointer.set((clientX-rect.left)/rect.width*2-1,-(clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,view);
    const found=raycaster.intersectObjects([...actorHits,...hits,...plotHits],false)[0];
    if(!found)return null;
    return {...found.object.userData,mesh:found.object};
  }

  function highlight(target){
    selected.visible=target?.id==='plot';
    if(!selected.visible)return;
    band.position.copy(target.mesh.position);
    band.position.y+=.042;
    band.scale.set(target.mesh.scale.x*.485,1,target.mesh.scale.z*.48);
  }

  function anchor(x,y,game){
    if(Math.abs(x-180)<38&&y>654)return project(new Vector3(pondX,.57,pondZ));
    if(Math.abs(x-884)<10&&y>=220&&y<=552)return project(new Vector3(11.0,1.65,3.2));
    if(Math.abs(x-70)<4&&y===300)return project(new Vector3(-8.92,1.18,3.45));
    if(x===560&&y===128)return project(new Vector3(4.6,1.39,-7.25));
    if(x===330&&y===104)return project(new Vector3(-4.95,2.8,-9.30));
    const pos=logical(x,y,game);pos.y+=.24;
    return project(pos);
  }

  return {
    update,aim,highlight,project,anchor,
    frameInterval:software?82:0,
    labels:()=>labels.map((label)=>({...label,...project(label.point)})),
    player:()=>project(farmer.position.clone().add(new Vector3(0,1.51,0))),
    pond:()=>project(new Vector3(pondX,.29,pondZ)),
    portrait:()=>renderer.domElement,
    turn:()=>{goalBearing=goalBearing>.3?-.13:.46},
    zoom:(delta)=>{goalZoom=clamp(goalZoom+delta,.83,1.32)},
  };
}
