/* The hall: a hypostyle hall at night whose columns are server racks.
   Draws with three.js. The page talks to it only through window.Hall. */
window.Hall = (() => {
const T = window.THREE;
if (!T) return null;

const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch = matchMedia('(pointer:coarse)').matches;
const canvas = document.getElementById('gl');
let R;
try { R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); }
catch { return null; }
const gl = R.getContext();
R.autoClear = false;
R.setClearColor(0x000000, 1);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new T.Vector3(x, y, z);
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- layout of the hall ---------- */
const COLX = [-12.6, -8.4, -4.2, 4.2, 8.4, 12.6], COLZ = [6.75, 2.25, -2.25, -6.75, -11.25, -15.75, -20.25, -24.75, -29.25];
const ROOF = 9.3, HOLO = V(0, 2.75, 0), TIP = 5.1;

/* ---------- uniforms shared by every material ---------- */
const U = {
  uT: { value: 0 }, uWave: { value: 0 }, uReveal: { value: 3.4 }, uHolo: { value: 0 }, uHall: { value: 1 },
  uTint: { value: new T.Color(.55, .8, 1) }, uLines: { value: 1 }, uPyr: { value: 0 }
};
const use = extra => Object.assign({}, U, extra);

const GLSL = `
precision highp float;
uniform float uT,uWave,uHolo,uHall,uReveal,uLines,uPyr; uniform vec3 uTint;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
const vec3 MOON=vec3(-.507,.845,.169);
/* moonlight that gets through the open strip above the aisle, cut by the cross beams */
float moonlight(vec3 p){
  float k=(${ROOF.toFixed(1)}-p.y)/MOON.y;vec2 q=p.xz+MOON.xz*k;float s=.12+k*.03;
  float open=smoothstep(3.25+s,3.25-s,abs(q.x));
  float bar=abs(fract(q.y/2.25)-.5)*2.25;
  return open*smoothstep(.36-s,.36+s,1.125-bar);}
vec3 fog(vec3 c,vec3 p){
  float d=length(p-cameraPosition);
  vec3 f=vec3(.010,.017,.036)*(.8+.7*smoothstep(0.,9.,p.y))+uTint*uHolo*.012*exp(-length(p.xz)*.12);
  return mix(f*uHall,c,exp(-max(d-7.,0.)*.052));}
/* the front that turns drawn lines into stone */
vec4 wake(vec3 c,vec3 p){
  float d=length(p*vec3(1.,.8,1.))+noise(p*1.4)*1.6;
  if(d>uWave)discard;
  float e=smoothstep(uWave-1.5,uWave,d)*step(uWave,58.);
  return vec4(c+(uTint*.7+.5)*e*e*2.4,1.);}
vec3 light(vec3 p,vec3 n,vec3 lampAt,vec3 lampTo){
  vec3 c=vec3(.007,.011,.024)*(.65+.35*n.y);
  c+=vec3(.34,.50,.95)*.42*moonlight(p)*max(dot(n,MOON),0.);
  vec3 h=vec3(0.,2.75,0.)-p;float d2=dot(h,h);
  c+=uTint*uHolo*1.75*max(dot(n,h)/sqrt(d2)*.86+.14,0.)/(1.+d2*.2);
  vec3 l=lampAt-p;float r=length(l);
  c+=vec3(1.,.50,.18)*1.75*max(dot(n,l/r)*.8+.2,0.)*exp(-r*.78)*smoothstep(0.,.5,dot(lampTo,-l)+.5);
  return c;}
`;

/* ---------- stone: columns, beams, steps, the hanging pyramid ---------- */
const stoneV = `
varying vec3 vP,vN,vL,vO;
void main(){
  vec4 p=vec4(position,1.);vO=normal;
  #ifdef USE_INSTANCING
  vO=instanceMatrix[3].xyz;p=instanceMatrix*p;
  #endif
  vL=position;p=modelMatrix*p;vP=p.xyz;vN=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*p;}`;
const stoneF = `
varying vec3 vP,vN,vL,vO;
void main(){
  vec3 n=normalize(vN),p=vP;float glow=0.;vec3 em=vec3(0.);
  float g=noise(p*3.1)*.6+noise(p*11.)*.4,alb=.13+.30*g*g*1.3;
  vec3 lampAt=vec3(sign(p.x)*2.4,.1,p.z),to=vec3(0.,1.,0.);
  #ifdef COLUMN
  float side=-sign(vO.x);
  lampAt=vO+vec3(side*1.75,.12,0.);
  /* racks: rows of slots cut around the shaft, a few with a lit lamp */
  float a=atan(vL.x,vL.z)/6.28318+.5,y=vL.y;
  float shaft=smoothstep(1.02,1.1,y)*smoothstep(6.2,6.1,y);
  float band=step(.16,fract((y-1.08)/1.68));
  vec2 c=vec2(a*26.,(y-1.08)/.14),id=floor(c),f=fract(c)-.5;
  float w=clamp(fwidth(c.y)*1.4,0.,1.);
  vec2 b=abs(f)-vec2(.43,.24);float sd=max(b.x,b.y);
  float slot=smoothstep(.05,-.05,sd)*(1.-w)*shaft*band;
  float lip=smoothstep(.09,.0,abs(sd+.01))*step(0.,-f.y)*(1.-w)*shaft*band;
  alb*=1.-.55*slot;alb+=.05*lip;
  float h=hash(id+floor(vO.xz*3.7)),on=step(.86,h);
  float beat=.35+.65*step(.45,fract(h*37.+uT*(.12+h*.5)));
  float dot_=smoothstep(.10,.03,length((f-vec2(.3,0.))*vec2(1.7,1.))*.62);
  vec3 lampCol=mix(uTint,vec3(1.,.62,.28),step(.965,h));
  em+=lampCol*on*beat*dot_*shaft*band*(1.-w*.7)*2.6;
  float ring=smoothstep(.05,.0,abs(fract((y-1.08)/1.68)-.08)-.012)*shaft;alb*=1.-.35*ring;
  /* papyrus ribs under the capital */
  float rib=smoothstep(6.35,6.7,y)*smoothstep(8.1,7.9,y);
  alb*=1.-.45*rib*smoothstep(.25,.5,abs(fract(a*24.)-.5));
  #endif
  #ifdef PYRAMID
  /* underside: a lamp matrix that feeds the tip */
  float up=clamp((p.y-${TIP.toFixed(1)})/2.7,0.,1.);
  vec2 m=vec2(dot(vL,normalize(cross(vO,vec3(0.,1.,0.)))),vL.y*1.2);
  vec2 k=fract(m*7.5)-.5;float aa=clamp(fwidth(m.x*7.5),0.,1.);
  float d=smoothstep(.26,.12,length(k))*(1.-aa)+aa*.12;
  float run=pow(.5+.5*sin(up*13.+uT*3.2),6.);
  em+=(uTint*.75+.25)*d*(uPyr*(.35+1.5*run)*(1.15-up)+uHolo*.12);
  alb*=.62;
  #endif
  vec3 col=light(p,n,lampAt,to)*alb;
  #ifdef COLUMN
  float r=length(p-lampAt);col+=vec3(1.,.5,.18)*.05*exp(-r*1.1);
  #endif
  #ifdef STEPS
  float rr=length(p.xz),ed=smoothstep(.05,.0,abs(rr-1.46))*step(.4,p.y);
  em+=(uTint*.7+.3)*ed*uHolo*2.2;
  #endif
  col=fog(col*uHall+em*mix(.35,1.,uHall),p);
  gl_FragColor=wake(col,p);
}`;
const stone = def => new T.ShaderMaterial({ uniforms: use(), defines: { [def]: 1 }, vertexShader: stoneV, fragmentShader: GLSL + stoneF, side: T.DoubleSide, extensions: { derivatives: true } });

const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 120), mir = new T.PerspectiveCamera();
mir.matrixAutoUpdate = false;
const add = (g, m, parent = scene) => { const o = new T.Mesh(g, m); o.frustumCulled = false; parent.add(o); return o; };

const prof = [[1.25, 0], [1.25, .22], [1.12, .3], [.84, .36], [.92, .7], [.96, 1.2], [.94, 3], [.88, 5], [.82, 6.2], [.86, 6.3], [.8, 6.42], [.84, 6.9], [1.0, 7.4], [1.34, 7.85], [1.62, 8.05], [1.62, 8.14], [1.0, 8.16], [1.0, 8.5]].map(p => new T.Vector2(...p));
const column = new T.LatheGeometry(prof, touch ? 26 : 40);
const cols = new T.InstancedMesh(column, stone('COLUMN'), COLX.length * COLZ.length);
{ let i = 0; const m = new T.Matrix4(); for (const x of COLX) for (const z of COLZ) cols.setMatrixAt(i++, m.makeTranslation(x, 0, z)); cols.frustumCulled = false; scene.add(cols); }

const plain = stone('PLAIN'), boxes = [];
const box = (w, h, d, x, y, z) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); boxes.push([w, h, d, x, y, z]); add(g, plain); };
for (const x of COLX) box(1.9, .85, 46, x, 8.92, -13);
for (const s of [-1, 1]) box(10.6, .3, 46, s * 8.6, 9.5, -13);
for (let z = 5.62; z > -34; z -= 4.5) box(7, .7, .7, 0, ROOF + .1, z);

const steps = add(new T.LatheGeometry([[0, .5], [1.5, .5], [1.55, .5], [1.55, .34], [2.05, .34], [2.05, .17], [2.6, .17], [2.6, 0]].reverse().map(p => new T.Vector2(...p)), 72).toNonIndexed(), stone('STEPS'));
steps.geometry.computeVertexNormals();

const pyr = new T.Group(); scene.add(pyr);
const PR = 2.55, PH = 2.7;
{ const g = new T.ConeGeometry(PR, PH, 4, 1).toNonIndexed(); g.rotateX(Math.PI); g.translate(0, TIP + PH / 2, 0); g.computeVertexNormals(); add(g, stone('PYRAMID'), pyr); }

/* ---------- far door and sky ---------- */
const flatV = `varying vec3 vP;varying vec2 vUv;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
{ const g = new T.PlaneGeometry(44, 14); g.translate(0, 7, -36);
  add(g, new T.ShaderMaterial({ uniforms: use(), vertexShader: flatV, side: T.DoubleSide, fragmentShader: GLSL + `varying vec3 vP;varying vec2 vUv;void main(){
    float y=vP.y,hw=1.75-y*.045,door=smoothstep(.12,-.12,abs(vP.x)-hw)*smoothstep(6.9,6.7,y);
    vec3 c=vec3(.012,.018,.034)*(.6+.5*noise(vP*.8));
    c=mix(c,mix(vec3(.085,.16,.36),vec3(.02,.04,.11),smoothstep(0.,6.5,y)),door);
    c+=vec3(.06,.10,.21)*exp(-abs(vP.x)*.42)*exp(-y*.11)*(1.-door);
    c*=mix(.5,1.,uHall);gl_FragColor=wake(c,vP*vec3(1.,1.,1.));}` }));
  const s = new T.SphereGeometry(90, 24, 12);
  add(s, new T.ShaderMaterial({ uniforms: use(), vertexShader: flatV, side: T.BackSide, depthWrite: false, fragmentShader: GLSL + `varying vec3 vP;varying vec2 vUv;void main(){
    vec3 d=normalize(vP);float w=smoothstep(8.,34.,uWave);
    vec3 c=mix(vec3(.006,.009,.018),vec3(.022,.040,.092),smoothstep(.0,.9,d.y))*mix(.55,1.,w);
    vec2 q=d.xz/(d.y+.25)*42.;vec2 i=floor(q);float h=hash(i);
    c+=vec3(.75,.85,1.)*step(.965,h)*smoothstep(.28,.0,length(fract(q)-.5))*(.5+.5*sin(uT*1.5+h*90.))*step(.05,d.y)*w*.8;
    gl_FragColor=vec4(c*mix(.5,1.,uHall),1.);}` })).renderOrder = -5; }

/* ---------- wet floor with a real reflection ---------- */
const floorU = use({ tRef: { value: null }, uRes: { value: new T.Vector2() } });
const floor = add(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({ uniforms: floorU, vertexShader: flatV, extensions: { derivatives: true }, fragmentShader: GLSL + `
  varying vec3 vP;uniform sampler2D tRef;uniform vec2 uRes;
  void main(){
    vec3 p=vP;vec2 g=p.xz/1.5;g.x+=.5*step(.5,fract(floor(g.y)*.5));
    vec2 f=abs(fract(g)-.5),w=fwidth(g)*1.2;float gap=max(smoothstep(.488-w.x,.5,f.x),smoothstep(.488-w.y,.5,f.y))*.8;
    float tone=hash(floor(g)),wet=smoothstep(.28,.62,noise(vec3(p.xz*.42,3.))+.18*tone);
    float t=uT*.55;vec2 rp=vec2(noise(vec3(p.xz*2.6,t))-.5,noise(vec3(p.zx*2.6,t+9.))-.5);
    float rr=length(p.xz);rp+=normalize(p.xz+1e-4)*sin(rr*5.-uT*1.8)*.16*exp(-rr*.28)*uHolo;
    vec2 uv=gl_FragCoord.xy/uRes+rp*vec2(.018,.05)*(.35+wet);
    vec3 r=texture2D(tRef,uv).rgb*.55+texture2D(tRef,uv+vec2(.0,.006)).rgb*.25+texture2D(tRef,uv-vec2(.0,.009)).rgb*.2;
    vec3 v=normalize(cameraPosition-p);float fr=pow(1.-clamp(v.y,0.,1.),2.6);
    float gx=sign(p.x)*(4.2+4.2*clamp(floor((abs(p.x)-2.1)/4.2),0.,2.)),gz=2.25+4.5*floor((p.z-2.25)/4.5+.5);
    vec3 lamp=vec3(gx-sign(gx)*1.75,.12,gz);
    vec3 c=light(p,vec3(0.,1.,0.),lamp,vec3(0.,1.,0.))*(.10+.10*tone+.07*noise(vec3(p.xz*9.,1.)))*(1.-.6*gap);
    c+=vec3(1.,.55,.22)*.035*exp(-length(p-lamp)*1.3);
    c+=r*mix(.16,.86,fr)*mix(.42,1.,wet)*(1.-gap*.55);
    gl_FragColor=wake(fog(c*uHall,p),p);
  }` }));
floor.rotation.x = -Math.PI / 2; floor.position.z = -16;

/* ---------- drawn lines: the plan of the hall ---------- */
const lineMat = own => new T.ShaderMaterial({ uniforms: use(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, defines: own ? { OWN: 1 } : {},
  vertexShader: `attribute float aS;varying vec3 vP;varying float vS;void main(){vS=aS;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: GLSL + `varying vec3 vP;varying float vS;void main(){
    float d=length(vP.xz)+vS*.9,a=smoothstep(uReveal,uReveal-1.6,d),front=smoothstep(uReveal-3.,uReveal,d)*a;
    #ifdef OWN
    a=1.;front=0.;
    #endif
    float far=exp(-max(length(vP-cameraPosition)-8.,0.)*.045);
    gl_FragColor=vec4(vec3(.62,.74,1.)*(.55+1.5*front)*a*far*uLines*(.75+.25*sin(vS*40.+uT*2.)),1.);}` });
const mk = (pts, own, parent = scene) => {
  const g = new T.BufferGeometry(), s = [];
  for (let i = 0; i < pts.length / 6; i++) { const r = rnd(); s.push(r, r); }
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(s, 1));
  const l = new T.LineSegments(g, lineMat(own)); l.frustumCulled = false; l.renderOrder = 4; parent.add(l); return l; };
const seg = (o, a, b) => o.push(...a, ...b);
const circle = (o, r, y, x = 0, z = 0, n = 48) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318; seg(o, [x + r * Math.cos(a), y, z + r * Math.sin(a)], [x + r * Math.cos(b), y, z + r * Math.sin(b)]); } };
const hallLines = [];
for (const x of COLX) for (const z of COLZ) {
  if (Math.abs(x) > 9 && z < -16) continue;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28318 + .2; for (let k = 3; k < prof.length - 2; k++) { const p = prof[k], q = prof[k + 1]; seg(hallLines, [x + p.x * Math.cos(a), p.y, z + p.x * Math.sin(a)], [x + q.x * Math.cos(a), q.y, z + q.x * Math.sin(a)]); } }
  for (const k of [0, 5, 8, 13, 15]) circle(hallLines, prof[k].x, prof[k].y, x, z, 20);
}
for (const [w, h, d, x, y, z] of boxes) { const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
  for (const a of Y) { for (const b of X) seg(hallLines, [b, a, Z[0]], [b, a, Z[1]]); for (const c of Z) seg(hallLines, [X[0], a, c], [X[1], a, c]); } }
for (let i = -8; i <= 8; i++) seg(hallLines, [i * 1.5, .01, 9], [i * 1.5, .01, -34]);
for (let z = 9; z > -34; z -= 1.5) seg(hallLines, [-12, .01, z], [12, .01, z]);
for (const [r, y] of [[2.6, 0], [2.6, .17], [2.05, .17], [2.05, .34], [1.55, .34], [1.55, .5], [1.46, .5]]) circle(hallLines, r, y, 0, 0, 72);
const lines = mk(hallLines, false);
const pl = []; { const c = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2; return [PR * Math.sin(a), TIP + PH, PR * Math.cos(a)]; }), tip = [0, TIP, 0];
  for (let i = 0; i < 4; i++) { seg(pl, c[i], c[(i + 1) % 4]); seg(pl, tip, c[i]); for (const k of [.45, .72]) seg(pl, c[i].map((v, j) => lerp(tip[j], v, k)), c[(i + 1) % 4].map((v, j) => lerp(tip[j], v, k))); } }
const pyrLines = mk(pl, true, pyr);

/* ---------- moonbeams, dust, projector cone ---------- */
const soft = (frag, u = {}) => new T.ShaderMaterial({ uniforms: use(u), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: flatV, fragmentShader: GLSL + frag });
[-1, -5.4, -9.9, -16.6, -23].forEach((z, i) => {
  const g = new T.PlaneGeometry(1, 1), k = .6 * ROOF, w = 1.7 + rnd() * .9, x = -1 + rnd() * 1.6, p = g.attributes.position;
  [[x - w, ROOF], [x + w, ROOF], [x - w + k, 0], [x + w + k, 0]].forEach(([a, b], j) => p.setXYZ(j, a, b, z + (b ? 0 : -1.2)));
  add(g, soft(`varying vec3 vP;varying vec2 vUv;uniform float uI;void main(){
    float x=(vP.x-(${ROOF.toFixed(1)}-vP.y)*.6-(${x.toFixed(3)}))/${w.toFixed(3)};
    float e=smoothstep(1.,.35,abs(x)),s=.45+.55*noise(vec3(x*4.+uI*7.,uT*.05,uI*3.)),d=.7+.3*noise(vec3(vP.xy*.7,uT*.12+uI));
    gl_FragColor=vec4(vec3(.30,.44,.82)*e*s*d*.10*smoothstep(-.5,3.,vP.y)*smoothstep(${ROOF.toFixed(1)},${(ROOF-2.6).toFixed(1)},vP.y)*mix(.34,1.,smoothstep(2.,24.,uWave))*mix(.35,1.,uHall),1.);}`, { uI: { value: i } })).renderOrder = 5;
});
const cone = add(new T.CylinderGeometry(.03, 1.42, TIP - .5, 48, 1, true).translate(0, .5 + (TIP - .5) / 2, 0), soft(`varying vec3 vP;varying vec2 vUv;void main(){
  vec3 v=normalize(cameraPosition-vP),n=normalize(vec3(vP.x,.6,vP.z));float f=pow(abs(dot(n,v)),1.5);
  float ln=.7+.3*sin(vP.y*26.-uT*5.);
  gl_FragColor=vec4((uTint*.7+.3)*f*ln*.085*uHolo*(.35+1.2*smoothstep(3.6,5.1,vP.y)),1.);}`)); cone.renderOrder = 6;
{ const n = touch ? 260 : 520, p = [], s = []; for (let i = 0; i < n; i++) { p.push((rnd() - .5) * 15, rnd() * 8, 9 - rnd() * 26); s.push(rnd()); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(s, 1));
  const d = new T.Points(g, new T.ShaderMaterial({ uniforms: use({ uPx: { value: 1 } }), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: GLSL.split('/* the front')[0] + `attribute float aS;uniform float uPx;varying float vA;void main(){vec3 p=position;p+=vec3(sin(uT*.13+aS*40.),sin(uT*.17+aS*70.)*.6,cos(uT*.11+aS*20.))*.7;
      vA=(.10+1.4*moonlight(p))*(.4+.6*aS)*mix(.3,1.,uHall);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(uPx*(.010+.016*aS)/-m.z,1.,9.);}`,
    fragmentShader: `precision highp float;varying float vA;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.6,.75,1.)*smoothstep(.5,.1,r)*vA*.5,1.);}` }));
  d.frustumCulled = false; d.renderOrder = 7; scene.add(d); var dust = d; }

/* ---------- hologram shapes, each a cloud sampled from surfaces ---------- */
const COUNT = touch ? 34000 : 78000;
function sample(parts) {                       /* parts: [geometry, matrix or null, weight, flat] */
  const tri = [], cum = []; let total = 0;
  const a = V(), b = V(), c = V(), ab = V(), ac = V();
  for (const [geo, mat, weight = 1, flat = 0] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (mat) g.applyMatrix4(mat);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      const s = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() * weight; if (!(s > 0)) continue;
      total += s; cum.push(total); tri.push([p, n, i, flat]); } }
  const P = new Float32Array(COUNT * 3), N = new Float32Array(COUNT * 3);
  for (let k = 0; k < COUNT; k++) {
    const r = rnd() * total; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < r ? lo = m + 1 : hi = m; }
    const [p, n, i, flat] = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
    for (let j = 0; j < 3; j++) { P[k * 3 + j] = p.array[i * 3 + j] * w + p.array[i * 3 + 3 + j] * u + p.array[i * 3 + 6 + j] * v;
      N[k * 3 + j] = flat ? 0 : n.array[i * 3 + j] * w + n.array[i * 3 + 3 + j] * u + n.array[i * 3 + 6 + j] * v; } }
  return { P, N };
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
const lathe = (pts, n = 48) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const tube = (pts, r, n = 40) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 8);
const slab = (pts, d) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };

/* small builders the shapes below share */
const rod = (a, b, r = .014, w = 3.4, flat = 1) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length();
  return [new T.CylinderGeometry(r, r, L, 7, 1, true), new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)), w, flat]; };
const poly = (p, close, ...o) => p.slice(0, close ? undefined : -1).map((a, i) => rod(a, p[(i + 1) % p.length], ...o));
const cage = (w, h, d, x = 0, y = 0, z = 0, ...o) => { const L = [], f = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * d / 2];
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.push(rod(f(-1, a, b), f(1, a, b), ...o), rod(f(a, -1, b), f(a, 1, b), ...o), rod(f(a, b, -1), f(a, b, 1), ...o)); return L; };
const block = (w, h, d, x = 0, y = 0, z = 0, weight = .5, flat = 0) => [new T.BoxGeometry(w, h, d), M(x, y, z), weight, flat];
const turn = (L, m) => L.map(([g, q, w, f]) => [g, q ? m.clone().multiply(q) : m, w, f]);

const SHAPES = {
  letter() {
    return turn([...cage(3.1, 1.95, .16, 0, 0, 0, .016, 4), block(3.1, 1.95, .16, 0, 0, 0, .32, 1), ...poly([[-1.55, .97, .1], [0, -.22, .16], [1.55, .97, .1]], false, .02, 6),
      ...poly([[-1.55, -.97, .1], [-.38, .1, .12]], false, .012, 4), ...poly([[1.55, -.97, .1], [.38, .1, .12]], false, .012, 4), [new T.SphereGeometry(.13, 18, 12), M(0, -.24, .2), 2.6]], M(0, .1, 0, -.22, -.3, .06)); },
  guide() {
    const L = []; for (const [x, y, z, k] of [[.34, .16, -.5, .16], [.16, .08, -.25, .2], [0, 0, 0, .3]]) L.push(...cage(2, 2.7, .03, x, y, z, .014, 4), block(2, 2.7, .03, x, y, z, k, 1));
    L.push(rod([-.75, 1, .04], [.35, 1, .04], .035, 5)); for (let i = 0; i < 9; i++) L.push(rod([-.75, .66 - i * .21, .04], [i % 4 === 3 ? .1 : .72 - (i * 37 % 5) * .07, .66 - i * .21, .04], .012, 6)); return turn(L, M(-.1, .05, 0, -.1, -.38, 0)); },
  capsule() {
    const half = s => { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; p.push([Math.cos(a) * .68, s * (.72 + Math.sin(a) * .68)]); } return s > 0 ? [[.68, 0], ...p] : [...p.reverse(), [.68, 0]]; };
    const L = [[lathe(half(1), 48), null, 1.5], [lathe(half(-1), 48), null, .55], [new T.TorusGeometry(.7, .022, 6, 90), M(0, 0, 0, Math.PI / 2), 6, 1]];
    for (let i = 0; i < 40; i++) L.push([new T.SphereGeometry(.05, 6, 5), M((rnd() - .5) * .8, -.15 - rnd() * .95, (rnd() - .5) * .8), 2, 1]); return turn(L, M(0, .05, 0, .2, 0, -.8, 1.15)); },
  cap() {
    const top = .45, L = [[new T.BoxGeometry(2.5, .07, 2.5), M(0, top, 0, 0, Math.PI / 4), .8], ...turn(cage(2.5, .07, 2.5, 0, 0, 0, .014, 4), M(0, top, 0, 0, Math.PI / 4)),
      [lathe([[.86, -.42], [.9, -.36], [.88, .1], [.8, .4]], 60), null, 1.3], [new T.TorusGeometry(.88, .016, 6, 90), M(0, -.4, 0, Math.PI / 2), 5, 1], [new T.SphereGeometry(.09, 14, 10), M(0, top + .07, 0), 3],
      [tube([[0, top + .08, 0], [.7, top + .1, .35], [1.35, top + .02, .7], [1.42, top - .5, .74], [1.42, top - 1, .74]], .02, 40), null, 5, 1], [new T.ConeGeometry(.12, .42, 14, 1, true), M(1.42, top - 1.15, .74), 3]]; return turn(L, M(0, 0, 0, .3, .1, -.06, 1.08)); },
  key() {
    const L = [[new T.TorusGeometry(.62, .13, 16, 80), M(-1.05, 0, 0), 1.3], [new T.CylinderGeometry(.1, .1, 2.1, 22, 1, true), M(.6, 0, 0, 0, 0, Math.PI / 2), 1.4], [new T.TorusGeometry(.15, .05, 10, 40), M(-.36, 0, 0, 0, Math.PI / 2), 1.6]];
    for (const [x, h] of [[1.5, .62], [1.2, .42], [.92, .54]]) L.push(block(.17, h, .12, x, -h / 2 - .05, 0, 1.6));
    L.push(...poly([[-1.5, -.45, .02], [-1.72, -.95, .05], [-1.28, -1.75, .06], [-.75, -1.55, .05], [-1.05, -.75, .03]], true, .018, 4)); return turn(L, M(.1, .3, 0, .1, -.3, .38, 1.05)); },
  chain() {
    const L = [], x = [-1.65, -.55, .55, 1.65], y = i => Math.sin(i * 1.5) * .3;
    x.forEach((c, i) => { L.push(...cage(.66, .66, .66, c, y(i), 0, .016, 4), block(.4, .4, .4, c, y(i), 0, 1.1)); if (i < 3) { const a = [c + .33, y(i), 0], b = [x[i + 1] - .36, y(i + 1), 0]; L.push(rod(a, b, .02, 5), [new T.ConeGeometry(.08, .18, 12), new T.Matrix4().compose(V(...b), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...b).sub(V(...a)).normalize()), V(1, 1, 1)), 3]); } });
    L.push(rod([1.98, y(3), 0], [2.3, y(3), 0], .02, 5), rod([2.3, y(3) + .16, 0], [2.3, y(3) - .16, 0], .02, 5)); return turn(L, M(-.1, 0, 0, .16, .12, 0)); },
  bars() { const L = []; [.42, .7, .95, 1.2, 1.5, 1.78, 2.1, 2.42, 2.75].forEach((h, i) => { const x = (i - 4) * .4; L.push(block(.27, h, .27, x, -1.3 + h / 2, 0, .85), ...cage(.27, h, .27, x, -1.3 + h / 2, 0, .01, 4)); }); L.push(rod([-1.95, -1.32, 0], [1.95, -1.32, 0], .014, 5)); return turn(L, M(0, 0, 0, .08, -.2, 0)); },
  office() {
    const L = [], hub = [0, .95, 0], sw = [[-1, .05, .25], [1, .05, -.25]], leaf = [[-1.95, -1, .5], [-1.2, -1.15, .9], [-.45, -1, .35], [.3, -1.1, -.6], [1.1, -1.15, .2], [1.95, -1, -.35], [1.75, .75, -.8]];
    L.push([new T.CylinderGeometry(.42, .42, .22, 40), M(...hub), 1.3], [new T.TorusGeometry(.44, .012, 5, 60), M(hub[0], hub[1] + .11, 0, Math.PI / 2), 5, 1]);
    sw.forEach(s => L.push(rod(hub, s, .016, 4), block(.78, .16, .36, ...s, 1.2), ...cage(.78, .16, .36, ...s, .01, 4)));
    leaf.forEach((p, i) => { L.push(rod(sw[i < 3 ? 0 : 1], p, .012, 4)); i === 2 || i === 6 ? L.push(...cage(.3, .56, .34, ...p, .012, 4), block(.3, .56, .34, ...p, .8)) : L.push(...cage(.46, .32, .05, ...p, .012, 4), block(.46, .32, .04, ...p, .9)); }); return turn(L, M(0, .1, 0, .16, 0, 0)); },
  sites() {
    const L = [], R = [[0, 1.05, 0], [-1.25, -.35, .3], [1.25, -.35, .3]], lan = [[0, 1.75, -.55], [-1.85, -1.1, .6], [1.85, -1.1, .6]];
    R.forEach((p, i) => { L.push([new T.CylinderGeometry(.36, .36, .2, 40), M(...p), 1.4], [new T.TorusGeometry(.37, .012, 5, 60), M(p[0], p[1] + .1, p[2], Math.PI / 2), 5, 1], rod(p, R[(i + 1) % 3], .02, 5), rod(p, lan[i], .012, 4), ...cage(.6, .34, .3, ...lan[i], .012, 4), block(.6, .34, .3, ...lan[i], .7));
      const q = R[(i + 1) % 3]; for (let k = 1; k < 6; k++) L.push([new T.SphereGeometry(.035, 8, 6), M(lerp(p[0], q[0], k / 6), lerp(p[1], q[1], k / 6), lerp(p[2], q[2], k / 6)), 3, 1]); }); return turn(L, M(0, -.05, 0, .2, 0, 0, 1.08)); },
  boxes() {                                    /* machines inside a machine */
    return turn([...cage(3, 2.3, 1.7, 0, 0, 0, .018, 4), ...cage(1.15, 1.5, 1, -.68, -.05, 0, .014, 4), ...cage(1.15, 1.5, 1, .68, -.05, 0, .014, 4), block(.8, 1.1, .7, -.68, -.05, 0, .8), block(.8, 1.1, .7, .68, -.05, 0, .8),
      ...[-.68, .68].flatMap(x => [rod([x - .3, .3, .37], [x - .12, .18, .37], .02, 5), rod([x - .12, .18, .37], [x - .3, .06, .37], .02, 5), rod([x - .05, .04, .37], [x + .22, .04, .37], .02, 5)]), ...[-1.2, -.9, -.6].map(x => [new T.SphereGeometry(.04, 8, 6), M(x, .97, .86), 4, 1])], M(0, 0, 0, .22, -.45, 0)); },
  chip() {
    const L = [block(1.9, .2, 1.9, 0, 0, 0, .8), ...cage(1.9, .2, 1.9, 0, 0, 0, .014, 4), ...cage(.95, .06, .95, 0, .13, 0, .016, 5), block(.8, .06, .8, 0, .13, 0, 1.1)];
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = (i - 4) * .2; for (const f of [(a, b, c) => [a, b, c], (a, b, c) => [c, b, a]]) L.push(...poly([f(t, 0, s * .95), f(t, 0, s * 1.2), f(t, -.22, s * 1.28), f(t, -.22, s * 1.42)], false, .022, 3)); }
    return turn(L, M(0, 0, 0, .72, .5, 0, 1.12)); },
  shop() {
    const a = .2, b = .58, c = slab([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]], .22); c.translate(0, -.18, -.02);
    return turn([...cage(3.2, 2.2, .08, 0, 0, 0, .016, 4), block(3.2, 2.2, .04, 0, 0, -.02, .22, 1), rod([-1.6, .74, .05], [1.6, .74, .05], .014, 5), ...[-1.4, -1.22, -1.04].map(x => [new T.SphereGeometry(.045, 10, 8), M(x, .92, .05), 4, 1]), rod([-.7, .92, .05], [1.3, .92, .05], .03, 2.6), [c, null, 1.6]], M(0, 0, 0, -.06, -.34, 0)); },
  phones() {
    const L = [], arc = []; for (let i = 0; i <= 30; i++) { const a = Math.PI * (1 - i / 30); arc.push([Math.cos(a) * 1.2, .1 + Math.sin(a) * 1.22, 0]); } L.push([tube(arc, .085, 70), null, 1.4], [tube(arc.slice(6, 25).map(p => [p[0] * .9, p[1] * .92 + .02, 0]), .11, 50), null, .8]);
    for (const s of [-1, 1]) L.push([new T.CylinderGeometry(.52, .46, .3, 44), M(s * 1.24, -.38, 0, 0, 0, Math.PI / 2), 1.1], [new T.TorusGeometry(.4, .13, 14, 50), M(s * 1.02, -.38, 0, 0, Math.PI / 2), .9], [new T.TorusGeometry(.3, .012, 5, 50), M(s * 1.41, -.38, 0, 0, Math.PI / 2), 6, 1], rod([s * 1.2, .1, 0], [s * 1.24, -.1, 0], .06, 2, 0));
    return turn(L, M(0, 0, 0, .1, -.5, .05, 1.1)); },
  squares() { const L = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) { const v = Math.max(0, Math.sin(i * 1.7 + j * 2.9) * .5 + Math.sin(i * .6 - j) * .5), h = .05 + v * v * .85; L.push(block(.2, h, .2, (i - 6) * .26, h / 2, (j - 3) * .26, .35 + v * 1.5)); } return turn(L, M(0, -.35, 0, .62, -.5, 0, 1.08)); },
  prompt() { const L = [[tube([[-1.3, .8, 0], [-.35, 0, 0], [-1.3, -.8, 0]].flatMap((p, i, a) => i ? [a[i - 1].map((v, k) => lerp(v, p[k], .97)), p] : [p]), .15, 80), null, 1], [new T.CylinderGeometry(.13, .13, 1.35, 24), M(.75, -.82, 0, 0, 0, Math.PI / 2), 1.2], ...cage(3.7, 2.7, .3, 0, 0, 0, .014, 4), rod([-1.85, 1.02, .15], [1.85, 1.02, .15], .012, 4)]; return turn(L, M(0, 0, 0, .04, -.32, 0, .92)); },
  column() { return [[lathe(prof.map(p => [p.x * .42, p.y * .42 - 1.75]), 60), null, 1], ...[1.1, 2.76, 4.42, 6.1].map(y => [new T.TorusGeometry(.4, .012, 5, 60), M(0, y * .42 - 1.75, 0, Math.PI / 2), 5, 1]), ...Array.from({ length: 130 }, () => { const a = rnd() * 6.28, y = 1.2 + rnd() * 4.8; return [new T.SphereGeometry(.018, 5, 4), M(Math.cos(a) * .4, y * .42 - 1.75, Math.sin(a) * .4), 7, 1]; })]; },
  plane() {                                    /* nose toward +x, then banked */
    const W = new T.Matrix4().multiply(M(0, .12, 0, .78, -.7, .3, 1.14)), on = m => W.clone().multiply(m), L = [];
    L.push([lathe([[0, -1.75], [.05, -1.7], [.1, -1.45], [.19, -1], [.21, -.4], [.21, .9], [.18, 1.3], [.11, 1.55], [0, 1.66]], 40), on(M(0, 0, 0, 0, 0, -Math.PI / 2)), 1.5]);
    const wing = slab([[.42, 0], [-.3, 0], [-.78, 1.62], [-.52, 1.62]], .035), tail = slab([[.2, 0], [-.2, 0], [-.42, .62], [-.26, .62]], .025);
    for (const s of [1, -1]) {
      L.push([wing, on(M(.12, -.05, s * .16, s * Math.PI / 2 - s * .1, 0, 0)), 1.25], [tail, on(M(-1.36, .05, s * .05, s * Math.PI / 2 - s * .1, 0, 0)), 1.5]);
      L.push([new T.CylinderGeometry(.095, .075, .42, 20, 1, true), on(M(.18, -.2, s * .68, 0, 0, Math.PI / 2)), 1.8]);
      const row = []; for (let i = 0; i < 17; i++) row.push([new T.SphereGeometry(.02, 6, 5), on(M(-.86 + i * .13, .075, s * .198)), 9, 1]); L.push(...row); }
    L.push([slab([[.3, 0], [-.22, 0], [-.52, .68], [-.3, .68]], .025), on(M(-1.38, .12, -.012)), 1.6]);
    /* the route it flies */
    const arc = []; for (let i = 0; i <= 40; i++) { const a = -2.5 + i / 40 * 3.6; arc.push([Math.cos(a) * 1.95, -.95 + Math.sin(a) * .16, Math.sin(a) * 1.55]); }
    L.push([tube(arc, .008, 90), null, 5, 1]); for (const i of [0, 40]) L.push([new T.SphereGeometry(.07, 14, 10), M(...arc[i]), 2.4]);
    return L; },
  bell() {
    return [
      [lathe([[1.28, -.52], [1.3, -.42], [1.24, -.38], [1.2, -.2], [1.1, .12], [.9, .44], [.62, .68], [.3, .8], [.12, .83]], 72), null, 1],
      [lathe([[1.5, -1.0], [1.52, -.93], [1.5, -.84], [1.34, -.8], [1.1, -.78], [0, -.78]], 72), null, .75],
      [new T.CylinderGeometry(.1, .1, .3, 20, 1, true), M(0, .93, 0), 1.6], [new T.SphereGeometry(.17, 24, 16), M(0, 1.1, 0, 0, 0, 0, [1, .55, 1]), 2.4],
      [new T.CylinderGeometry(.16, .22, .28, 24, 1, true), M(0, -.66, 0), 1.3],
      [new T.TorusGeometry(1.29, .014, 6, 110), M(0, -.46, 0, Math.PI / 2), 6, 1]]; },
  tree() {                                     /* a balanced search tree, 15 keys */
    const L = [], pos = i => { const d = Math.floor(Math.log2(i + 1)), n = 1 << d, k = i + 1 - n; const x = ((k + .5) / n - .5) * 3.5; return [x, 1.3 - d * .82, .42 * Math.cos(x * 1.1) - .3]; };
    for (let i = 0; i < 15; i++) { const p = pos(i), r = [.2, .16, .135, .11][Math.floor(Math.log2(i + 1))];
      L.push([new T.SphereGeometry(r, 26, 18), M(...p), 1.5]);
      if (i) { const q = pos((i - 1) >> 1); L.push([tube([q, [lerp(q[0], p[0], .5), lerp(q[1], p[1], .42), lerp(q[2], p[2], .5)], p], .014, 20), null, 3.4, 1]); }
      L.push([new T.TorusGeometry(r * 1.55, .006, 5, 44), M(...p), 5, 1]); }
    return L; },
  lock() {
    const w = 1.05, h = .8, r = .26, s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const k = new T.Path(); k.absarc(0, .12, .19, -.95, Math.PI + .95, false); k.lineTo(-.15, -.42); k.lineTo(.15, -.42); s.holes.push(k);
    const g = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -.25);
    const hook = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24); hook.push([Math.cos(a) * .68, .72 + Math.sin(a) * .68, 0]); }
    const edge = k.getPoints(40).map(p => [p.x, p.y, .31]);
    return [[g, M(0, -.42, 0), .85], [tube([[-.68, .25, 0], ...hook, [.68, .25, 0]], .125, 70), null, 1.25], [tube([...edge, edge[0]], .012, 80), M(0, -.42, 0), 12, 1]]; },
  palm() {                                     /* taller than the rest: it stands on the steps */
    const L = [], top = [.34, 3.05, 0], q = t => [Math.sin(t * 1.9) * .52 - .18 * t, -2.2 + t * 5.25, Math.sin(t * 2.4) * .16];
    const tr = []; for (let i = 0; i <= 20; i++) tr.push(q(i / 20)); const end = tr[20];
    L.push([tube(tr, .13, 60), null, .9]);
    for (let i = 0; i < 26; i++) { const p = q(i / 26); L.push([new T.TorusGeometry(.165 - i * .0016, .02, 5, 26), M(p[0], p[1], p[2], Math.PI / 2 + .12), 2.2]); }
    for (let f = 0; f < 19; f++) {
      const a = f / 19 * 6.283 * 3.02 + f * .13, lift = 1.15 - (f / 19) * 1.55, len = 2.05 + rnd() * .5, rib = [];
      const at = s => { const o = s * len; return V(end[0] + Math.cos(a) * o * (1 - .18 * s), end[1] + lift * o * .72 - (1.05 + (1 - lift) * .15) * o * o * .34, end[2] + Math.sin(a) * o * (1 - .18 * s)); };
      for (let i = 0; i <= 10; i++) rib.push(at(i / 10).toArray()); L.push([tube(rib, .012, 26), null, 2.6, 1]);
      const side = V(-Math.sin(a), 0, Math.cos(a)), pts = [];
      for (let i = 2; i < 34; i++) { const s = i / 34, b = at(s), t = at(Math.min(1, s + .03)).sub(b).normalize(), l = .62 * Math.sin(Math.PI * Math.min(1, s * .86 + .16)) + .06;
        for (const d of [-1, 1]) { const e = b.clone().addScaledVector(side, d * l * .8).addScaledVector(t, l * .62); e.y -= l * .34;
          const wv = t.clone().multiplyScalar(.017); pts.push(...b.clone().add(wv).toArray(), ...b.clone().sub(wv).toArray(), ...e.toArray()); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pts.map(() => 0), 3)); L.push([g, null, 1.5, 1]); }
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = .12 + rnd() * .3; L.push([new T.SphereGeometry(.055, 8, 6), M(end[0] + Math.cos(a) * r, end[1] - .12 - rnd() * .5, end[2] + Math.sin(a) * r), 1.6]); }
    return L; }
};
const cloud = {}, shape = n => cloud[n] || (cloud[n] = sample(SHAPES[n]()));

const TR = 9, trail = Array.from({ length: TR }, () => new T.Vector4(0, -50, 0, 0)), push = Array.from({ length: TR }, () => new T.Vector3());
const pg = new T.BufferGeometry();
const attr = (n, a, s) => { const b = new T.BufferAttribute(a, s); b.usage = T.DynamicDrawUsage; pg.setAttribute(n, b); return b; };
const aA = attr('position', new Float32Array(COUNT * 3), 3), aNA = attr('aNA', new Float32Array(COUNT * 3), 3), aB = attr('aB', new Float32Array(COUNT * 3), 3), aNB = attr('aNB', new Float32Array(COUNT * 3), 3);
{ const r = new Float32Array(COUNT * 4); for (let i = 0; i < r.length; i++) r[i] = rnd(); attr('aR', r, 4); }
const pu = use({ uMix: { value: 1 }, uBirth: { value: 0 }, uRot: { value: 0 }, uPx: { value: 1 }, uTrail: { value: trail }, uPush: { value: push }, uPulse: { value: 9 }, uGain: { value: 1 }, uThin: { value: 1 } });
const pts = new T.Points(pg, new T.ShaderMaterial({ uniforms: pu, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `precision highp float;
  attribute vec3 aNA,aB,aNB;attribute vec4 aR;uniform float uT,uMix,uBirth,uRot,uPx,uPulse,uGain,uThin;uniform vec4 uTrail[${TR}];uniform vec3 uPush[${TR}];
  varying float vB,vW;
  void main(){
    float m=smoothstep(0.,1.,clamp(uMix*1.7-aR.x*.7,0.,1.)),f=sin(m*3.14159);
    vec3 p=mix(position,aB,m),n=mix(aNA,aNB,m);
    vec3 sw=vec3(sin(p.y*2.1+uT*1.1+aR.w*6.28),cos(p.z*2.3+uT*.9+aR.y*6.28),sin(p.x*2.+uT*1.3+aR.z*6.28));
    p+=f*(sw*.62+vec3(0.,(aR.y-.45)*1.7,0.));float tw=f*(aR.z*2.6+.5);
    p+=n*.012*sin(uT*2.2+aR.w*50.)+sw*.007;
    float loose=step(.972,aR.y),lf=fract(uT*.07+aR.w);p+=loose*(sw*.35*lf+vec3(0.,lf*1.5,0.));
    float a=uRot+tw,c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;
    p+=vec3(${HOLO.x.toFixed(2)},${HOLO.y.toFixed(2)},${HOLO.z.toFixed(2)});
    float b=clamp(uBirth*2.-aR.x,0.,1.),be=b*b*(3.-2.*b);
    vec3 src=vec3(0.,${TIP.toFixed(2)},0.)+(aR.yzw-.5)*vec3(.2,.1,.2);
    vec3 fall=vec3((aR.y-.5)*1.7*(1.-b),0.,(aR.z-.5)*1.7*(1.-b))*sin(be*3.14159);
    p=mix(src,p,be)+fall;
    float hot=0.;
    for(int i=0;i<${TR};i++){vec3 d=p-uTrail[i].xyz;float q=dot(d,d),k=uTrail[i].w*exp(-q*2.6);hot+=k;
      p+=k*(uPush[i]*(.5+aR.z)+normalize(d+1e-3)*.34*(.3+aR.y)+(aR.yzw-.5)*.34);}
    float sh=length(p-vec3(${HOLO.toArray().map(v => v.toFixed(2)).join(',')}));hot+=1.6*exp(-pow((sh-uPulse)*4.,2.));
    p+=normalize(p-vec3(0.,2.75,0.)+1e-3)*.1*exp(-pow((sh-uPulse)*4.,2.));
    vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    float nl=length(n);vec3 e=normalize(cameraPosition-p);
    float rim=nl>.2?.13+1.15*pow(1.-abs(dot(n/max(nl,1e-3),e)),1.7):.85;
    vB=mix(rim,.62,f)*(.72+.28*sin(p.y*34.-uT*3.))*(1.+min(hot,2.)*.55)*uGain*smoothstep(0.,.12,uBirth*2.-aR.x);
    vB*=loose>.5?1.-lf:1.;vW=clamp(hot*.5,0.,1.);
    float px=uPx*(.0085+.0125*aR.z*aR.z)*uThin/-v.z;gl_PointSize=clamp(px,1.,14.);vB*=min(px,1.)*min(px,1.);
  }`,
  fragmentShader: `precision highp float;uniform vec3 uTint;varying float vB,vW;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;
    vec3 c=mix(uTint,vec3(1.),.22+.6*vW);gl_FragColor=vec4(c*vB*smoothstep(.5,.16,r)*.62,1.);}` }));
pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts);

let now = 'plane', mixT = 1, bakeNeeded = false;
function put(name, instant) {
  const s = shape(name), m = pu.uMix.value;
  if (instant || calm) { aA.array.set(s.P); aNA.array.set(s.N); }
  else if (m >= 1) { aA.array.set(aB.array); aNA.array.set(aNB.array); }
  else { const k = m * m * (3 - 2 * m); for (let i = 0; i < aA.array.length; i++) { aA.array[i] = lerp(aA.array[i], aB.array[i], k); aNA.array[i] = lerp(aNA.array[i], aNB.array[i], k); } }
  aB.array.set(s.P); aNB.array.set(s.N);
  for (const a of [aA, aNA, aB, aNB]) a.needsUpdate = true;
  pu.uMix.value = instant || calm ? 1 : 0; now = name;
}

/* ---------- post: bloom, soft focus, grade ---------- */
const half = !!R.extensions.get('EXT_color_buffer_float'), type = half ? T.HalfFloatType : T.UnsignedByteType;
const opt = { type, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false };
const quadS = new T.Scene(), quadC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadS.add(quad);
const pass = (frag, u) => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: 'precision highp float;varying vec2 vUv;' + frag });
const down = pass(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){
  vec3 c=texture2D(t,vUv).rgb*4.+texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv-vec2(px.x,-px.y)).rgb;c/=8.;
  float l=max(c.r,max(c.g,c.b));c*=th>0.?max(l-th,0.)/max(l,1e-4):1.;gl_FragColor=vec4(min(c,vec3(6.)),1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
const up = pass(`uniform sampler2D t,t2;uniform vec2 px;uniform float k;void main(){vec3 c=vec3(0.);
  c+=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb;
  c+=2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+vec2(1.,1.)*px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb+texture2D(t,vUv-px).rgb);
  gl_FragColor=vec4(mix(texture2D(t2,vUv).rgb,c/12.,k),1.);}`, { t: { value: null }, t2: { value: null }, px: { value: new T.Vector2() }, k: { value: .62 } });
const grade = pass(`uniform sampler2D t,b;uniform float uT,blur,flash;uniform vec2 asp;
  float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p+19.19);return fract(p.x*p.y);}
  void main(){vec3 s=texture2D(t,vUv).rgb,g=texture2D(b,vUv).rgb;
    vec3 c=mix(s+g*1.15,g*1.05,blur);c+=flash*vec3(.75,.88,1.);
    vec2 q=(vUv-.5)*asp;c*=1.-.55*smoothstep(.35,1.15,length(q));
    c*=1.3;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
    c+=(h(vUv*917.+fract(uT))-.5)*.022;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, uT: U.uT, blur: { value: 0 }, flash: { value: 0 }, asp: { value: new T.Vector2(1, 1) } });
let rt, ref, chain = [], W = 1, H = 1, q = 1, dpr = 1;
const blit = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(quadS, quadC); };
function build() {
  W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
  dpr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.75) * q; R.setPixelRatio(dpr); R.setSize(W, H, false);
  const w = Math.max(2, Math.round(W * dpr)), h = Math.max(2, Math.round(H * dpr));
  for (const x of [rt, ref, ...chain]) x && x.dispose();
  const make = ms => { const o = Object.assign({}, opt, { depthBuffer: true }); const x = ms ? new T.WebGLMultisampleRenderTarget(w, h, o) : new T.WebGLRenderTarget(w, h, o); if (ms) x.samples = 4; return x; };
  const ms = R.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget && q > .7;
  rt = make(ms); if (ms) { R.setRenderTarget(rt); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { rt.dispose(); rt = make(false); } }
  ref = new T.WebGLRenderTarget(w >> 1, h >> 1, Object.assign({}, opt, { depthBuffer: true }));
  chain = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); chain.push(new T.WebGLRenderTarget(a, b, opt), i < 5 ? new T.WebGLRenderTarget(a, b, opt) : null); }
  floorU.tRef.value = ref.texture; floorU.uRes.value.set(w, h);
  grade.uniforms.asp.value.set(Math.max(1, W / H * .8), Math.max(1, H / W * .62)); frame0 = 0;
}

/* ---------- camera and state ---------- */
const wide = () => W / H > 1.02;
const SHOT = {
  gate: () => wide() ? { p: [0, 1.9, 13.2], l: [0, 3.15, 0], f: 36, s: [0, 0] } : { p: [0, 1.9, 14.6], l: [0, 3.2, 0], f: 50, s: [0, .06] },
  hub: () => wide() ? { p: [-.5, 2.0, 12.2], l: [0, 3.0, 0], f: 37, s: W <= 1020 ? [.36, .04] : [W / H > 1.5 ? -.12 : -.2, 0] } : { p: [-.25, 2.1, 12.4], l: [0, 2.95, 0], f: 50, s: [0, .2] },
  page: () => wide() ? { p: [2.6, 2.6, 7.4], l: [0, 2.7, 0], f: 40, s: [-.1, 0] } : { p: [1.6, 2.5, 8.4], l: [0, 2.7, 0], f: 50, s: [0, .35] },
  about: () => wide() ? { p: [.6, 2.2, 13.4], l: [0, 3.75, 0], f: 37, s: [-.44, .06] } : { p: [.3, 2.2, 14.6], l: [0, 3.5, 0], f: 50, s: [0, .34] }
};
const C = { p: V(0, 1.9, 13.2), l: V(0, 3.15, 0), f: 36, s: [0, 0] };
const S = { view: 'gate', hold: 0, holding: false, lit: calm ? 60 : 0, open: false, lift: 0, spin: 0, blur: 0, tint: new T.Color(.55, .8, 1), hall: 1, flash: 0 };
const mouse = { x: 0, y: 0, sx: 0, sy: 0, on: false }, last = V(), cur = V(), prev = V(); let ti = 0, pulse = 9;
const damp = (a, b, r, dt) => lerp(a, b, calm ? 1 : 1 - Math.exp(-r * dt));

function aim(x, y, out) {                      /* screen point to the hologram's plane */
  const d = V(x, y, .5).unproject(cam).sub(cam.position).normalize(), t = -cam.position.z / d.z; return out.copy(cam.position).addScaledVector(d, t); }
function move(x, y) { const r = canvas.getBoundingClientRect(); mouse.x = (x - r.left) / r.width * 2 - 1; mouse.y = -((y - r.top) / r.height * 2 - 1); if (!mouse.on) { aim(mouse.x, mouse.y, prev); mouse.on = true; } }

let onEnter = () => {}, onHold = () => {}, onFrame = () => {};
function enter(fast) { if (S.open) return; S.open = true; S.holding = false; S.view = S.view === 'gate' ? 'hub' : S.view; if (fast || calm) { S.lit = 60; S.hold = 1; U.uReveal.value = 60; pu.uBirth.value = 1; } else S.flash = .5; pulse = 0; onEnter(); }

let skip = false, t = 0, frame0 = 0, slow = 0, lastT = 0;
function step(dt) {
  t += calm ? 0 : dt; U.uT.value = t + 20;
  if (!S.open) {
    S.hold = clamp(S.hold + (S.holding ? dt / 1.5 : -dt / .9)); onHold(S.hold);
    U.uReveal.value = damp(U.uReveal.value, 3.6 + S.hold * S.hold * 34, 6, dt); pu.uBirth.value = damp(pu.uBirth.value, S.hold * .5, 7, dt);
    if (S.hold >= 1) enter();
  } else {
    S.lit = Math.min(60, S.lit + dt * (5 + S.lit * 1.15)); U.uReveal.value = Math.min(60, U.uReveal.value + dt * 26);
    pu.uBirth.value = Math.min(1, pu.uBirth.value + dt * .62); }
  U.uWave.value = S.lit; S.flash = damp(S.flash, 0, 3.4, dt); grade.uniforms.flash.value = S.flash * .3;
  U.uLines.value = damp(U.uLines.value, S.open ? .05 : .62, S.open ? .9 : 4, dt);
  const about = S.view === 'about', page = S.view === 'page' || (about && S.deep);
  U.uHolo.value = damp(U.uHolo.value, S.open ? (about ? .6 : 1) * (.93 + .07 * Math.sin(t * 7.3) * Math.sin(t * 3.1)) : S.hold * .5, 3, dt);
  U.uPyr.value = damp(U.uPyr.value, S.open ? 1 : .25 + S.hold * 1.6, 4, dt);
  S.hall = damp(S.hall, page ? .3 : about ? .5 : 1, 2.6, dt); U.uHall.value = S.hall;
  U.uTint.value.lerp(S.tint, calm ? 1 : 1 - Math.exp(-2.6 * dt));
  S.blur = damp(S.blur, page ? 1 : 0, 3.2, dt); grade.uniforms.blur.value = S.blur * .96;
  pu.uGain.value = damp(pu.uGain.value, page ? .55 : about ? .95 : 1, 3, dt);
  pu.uMix.value = Math.min(1, pu.uMix.value + dt / 1.35);
  S.lift = damp(S.lift, about ? 5.5 : 0, 1.8, dt); pyr.position.y = S.lift + Math.sin(t * .7) * .05; pyr.rotation.y = t * .11 + .5; cone.visible = S.lift < 2;
  S.spin = now === 'palm' ? Math.sin(t * .16) * .5 : now === 'bell' || now === 'column' || now === 'chip' ? t * .25 : Math.sin(t * .34) * .5; pu.uRot.value = damp(pu.uRot.value, S.spin, 3, dt);
  pulse += dt * 3.4; pu.uPulse.value = pulse;

  const g = SHOT[S.view](), r = S.open ? 1.9 : 4;
  mouse.sx = damp(mouse.sx, mouse.on && !calm ? mouse.x : 0, 2.4, dt); mouse.sy = damp(mouse.sy, mouse.on && !calm ? mouse.y : 0, 2.4, dt);
  for (let i = 0; i < 3; i++) { C.p.setComponent(i, damp(C.p.getComponent(i), g.p[i], r, dt)); C.l.setComponent(i, damp(C.l.getComponent(i), g.l[i], r, dt)); }
  C.f = damp(C.f, g.f, r, dt); C.s[0] = damp(C.s[0], g.s[0], r, dt); C.s[1] = damp(C.s[1], g.s[1], r, dt);
  const sway = calm ? 0 : 1; cam.position.set(C.p.x + mouse.sx * .55 + Math.sin(t * .21) * .12 * sway, Math.max(.6, C.p.y + mouse.sy * .28 + Math.sin(t * .27) * .06 * sway), C.p.z); cam.lookAt(C.l);
  cam.fov = C.f; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = -C.s[0]; cam.projectionMatrix.elements[9] = -C.s[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();

  for (const v of trail) v.w *= Math.exp(-dt * 1.7);
  if (mouse.on && !calm) { aim(mouse.x, mouse.y, cur); const d = cur.distanceTo(prev);
    if (d > .17) { const v = trail[ti % TR], k = push[ti % TR]; k.subVectors(cur, prev).multiplyScalar(1 / Math.max(d, .2)).multiplyScalar(.55); v.set(cur.x, cur.y, cur.z, Math.min(1.15, .35 + d * 1.9)); prev.copy(cur); ti++; } }
  const px = H * dpr * cam.projectionMatrix.elements[5] * .5; pu.uPx.value = px * 1.25; dust.material.uniforms.uPx.value = px * 1.6; pu.uThin.value = touch ? 1.25 : 1;
}
const flip = new T.Matrix4().makeScale(1, -1, 1);
function draw() {
  mir.matrix.multiplyMatrices(flip, cam.matrixWorld); mir.matrixWorldNeedsUpdate = true; mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  floor.visible = false; const L = lines.visible; if (S.lit > .5) { lines.visible = false; R.setRenderTarget(ref); R.clear(); R.render(scene, mir); } lines.visible = L; floor.visible = true;
  R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
  let src = rt; const th = lerp(.55, 0, S.blur);
  for (let i = 0; i < 6; i++) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.th.value = i ? 0 : th; blit(down, chain[i * 2]); src = chain[i * 2]; }
  for (let i = 4; i >= 0; i--) { up.uniforms.t.value = src.texture; up.uniforms.t2.value = chain[i * 2].texture; up.uniforms.px.value.set(1 / src.width, 1 / src.height); up.uniforms.k.value = lerp(.64, .985, S.blur); blit(up, chain[i * 2 + 1]); src = chain[i * 2 + 1]; }
  grade.uniforms.t.value = rt.texture; grade.uniforms.b.value = src.texture; blit(grade, null);
}
function loop(ms) {
  requestAnimationFrame(loop); if (document.hidden) { lastT = ms; return; }
  const raw = (ms - lastT) / 1000; lastT = ms; const dt = clamp(raw, .001, .05);
  step(dt); if (S.blur < .97 || (skip = !skip)) draw(); onFrame();   /* behind a page the hall is blurred, so every other frame is enough */
  /* keep it smooth: if frames run long, draw fewer pixels, then fewer points */
  if (++frame0 > 20) { slow = lerp(slow, raw > .2 ? .016 : raw, .06); if (frame0 > 80 && slow > .0245 && q > .5) { q *= .8; slow = .016; pg.setDrawRange(0, Math.round(COUNT * Math.max(.45, q))); build(); } }
}
put('plane', true); build(); R.compile(scene, cam);

addEventListener('resize', () => { if (Math.abs(canvas.clientWidth - W) > 1 || Math.abs(canvas.clientHeight - H) > 1) build(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('nogl'); });
requestAnimationFrame(ms => { lastT = ms; loop(ms); });

return {
  hold(v) { if (!S.open) S.holding = v; }, enter, move, leave() { mouse.on = false; },
  pulse() { pulse = 0; },
  go(view, deep) { S.view = view; S.deep = deep; },
  warm(names) { names.forEach((n, i) => setTimeout(() => shape(n), 250 + i * 220)); },   /* build the neighbours before they are needed */
  rebuild() { S.lit = calm ? 60 : 0; U.uReveal.value = calm ? 60 : 3.4; pu.uBirth.value = calm ? 1 : 0; U.uLines.value = .62; pulse = 0; },
  stats() { return { points: Math.min(COUNT, pg.drawRange.count), columns: COLX.length * COLZ.length, fps: Math.round(1 / Math.max(slow || .016, .004)), pixels: Math.round(W * dpr) + ' × ' + Math.round(H * dpr) }; },
  show(name, tint) { S.tint.setRGB(...tint); if (name !== now) put(name); },
  hooks(h) { onEnter = h.enter || onEnter; onHold = h.hold || onHold; onFrame = h.frame || onFrame; },
  at() { const v = HOLO.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, H * cam.projectionMatrix.elements[5] / 2 / cam.position.distanceTo(HOLO)]; }
};
})();
