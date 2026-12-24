// Penonton: menggambar dunia dari dunia.js seperti air kolam di bawah mikroskop terang.
import { World, W, H, KIND, PREY, PRED, GENOME, SECTORS, NIN, HID, MEM, NW, reach } from './dunia.js'
const $ = id => document.getElementById(id), cv = $('air'), over = $('lapis'), ov = over.getContext('2d')
const gl = cv.getContext('webgl2', { antialias: false, alpha: false })
if (!gl) { $('isi').textContent = 'Browser ini tidak mendukung WebGL2, coba Chrome atau Safari terbaru.'; throw Error('webgl2') }
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2
const num = n => n.toLocaleString('id-ID'), wrapD = (d, s) => d - Math.round(d / s) * s
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- potret penghuni di tiap zaman
const info = await fetch('data/zaman.json').then(r => r.json())
const raw = new Int16Array(await fetch('data/zaman.bin').then(r => r.arrayBuffer()))
const eras = info.potret.map(s => [0, 1].map(k => Array.from({ length: s.n[k] }, (_, i) => {
  const g = new Float32Array(GENOME), o = (s.mulai + (k ? s.n[0] : 0) + i) * GENOME
  for (let q = 0; q < NW; q++) g[q] = raw[o + q] * s.skala / 32767
  g[NW] = raw[o + NW] / 5000; g[NW + 1] = raw[o + NW + 1] / 32767
  return g
})))
const era = [eras.length - 1, eras.length - 1]
let world, prevX, prevY, prevA, phase, follow = -1, followId = 0, catches = [], hunters = 0
function populate() {
  world = new World(Date.now() % 1e6, { empty: true })
  for (const k of [PREY, PRED]) {
    const from = eras[era[k]][k], n = k ? 36 : 180
    for (let i = 0; i < n; i++) world.add(k, from[i % from.length], { gen: info.potret[era[k]].gen[k], e: KIND[k].birth * (.4 + .4 * Math.random()) })
  }
  for (let i = 0; i < 300; i++) world.sprout()
  prevX = Float32Array.from(world.x); prevY = Float32Array.from(world.y); prevA = Float32Array.from(world.a)
  phase = new Float32Array(world.max).map(() => Math.random() * TAU); catches = []; hunters = world.count[1]; release()
}

// ---------- WebGL
const HEAD = '#version 300 es\nprecision highp float; precision highp int;\n'
function program(vs, fs) {
  const p = gl.createProgram()
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o)
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o)
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name) }
  return { p, u }
}
const VIEW = `uniform vec2 uCam,uHalf; uniform float uZoom;
const vec2 Q[4]=vec2[4](vec2(-1,-1),vec2(1,-1),vec2(-1,1),vec2(1,1)); const vec2 S=vec2(${W}.,${H}.);
vec2 rel(vec2 p){ vec2 d=p-uCam; return d-round(d/S)*S; }
vec4 clip(vec2 d){ return vec4(d*uZoom/uHalf*vec2(1,-1),0,1); }
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
`
const pBack = program(`void main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }`, `out vec4 o; uniform vec2 uHalf,uCam; uniform float uZoom;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec2 p=(gl_FragCoord.xy-uHalf)/uHalf.y; vec2 w=(gl_FragCoord.xy-uHalf)*vec2(1,-1)/uZoom+uCam;
  float r=length(p*vec2(.82,1)); vec3 c=mix(vec3(.945,.965,.925),vec3(.70,.785,.735),smoothstep(.25,1.75,r));
  c*=1.-.035*n(w*.011)-.02*n(w*.05); c+=(h(gl_FragCoord.xy)-.5)*.012; o=vec4(c,1); }`)
const pPlant = program(VIEW + `layout(location=0) in vec3 aP; out vec2 q; flat out float s; flat out float k;
void main(){ s=aP.z; float r=6.5*(.7+.5*hash(s)); q=Q[gl_VertexID]; vec2 d=rel(aP.xy)+q*(r+1.5/uZoom); q*=(r+1.5/uZoom)/r; k=r*uZoom; gl_Position=clip(d); }`,
`in vec2 q; flat in float s; flat in float k; out vec4 o; float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float a=0.; for(int i=0;i<4;i++){ float f=float(i); vec2 c=vec2(cos(s*2.4+f*1.7),sin(s*2.4+f*1.7))*.42*step(.5,f); float r=.34+.16*hash(s+f);
  float d=length(q-c)-r, blur=.10+.35*hash(s*3.1); a=max(a,smoothstep(blur,-blur,d)*(.62+.3*smoothstep(.12,.0,abs(d+.08)))); }
  o=vec4(mix(vec3(1),vec3(.52,.66,.24),a*.85),1); }`)
const pBody = program(VIEW + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC;
out vec2 q; flat out vec4 B; flat out vec4 C; flat out float px;
void main(){ float r=aB.y; vec2 t=Q[gl_VertexID]; q=vec2(mix(-4.4,2.1,t.x*.5+.5),t.y*1.75); float c=cos(aA.z),s=sin(aA.z);
  gl_Position=clip(rel(aA.xy)+vec2(q.x*c-q.y*s,q.x*s+q.y*c)*r); B=aB; C=aC; px=1./(r*uZoom); }`,
`in vec2 q; flat in vec4 B; flat in vec4 C; flat in float px; out vec4 o; // B: kind, r, hue, eye width. C: speed, phase, fed, energy
float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
vec3 hsl(float h,float s,float l){ vec3 k=abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.; return l+s*(clamp(k,0.,1.)-.5)*(1.-abs(2.*l-1.)); }
float body(vec2 p,float kind){
  if(kind<.5) return length(p*vec2(.88,1.12+.16*p.x))-1.;
  float x=clamp(p.x/1.72,-1.,1.); return max(abs(p.y)-.66*pow(max(cos(x*1.5708),0.),.72)*(1.-.18*x),abs(p.x)-1.72);
}
void main(){
  float kind=B.x, tri=abs(fract(B.z)*2.-1.); vec3 tint=kind<.5?hsl(mix(.40,.62,tri),.62,.40):hsl(mix(-.03,.10,tri),.72,.45);
  float d=body(q,kind), aa=px*1.2; vec3 t=vec3(1);
  // tail
  float back=kind<.5?-.95:-1.45, s=back-q.x; if(s>0.){ float len=kind<.5?1.9:2.5, u=s/len;
    float y=sin(s*2.7-C.y)*(.10+.30*C.x)*smoothstep(0.,1.,u+.25)*(kind<.5?1.:1.15); float w=mix(.13,.02,min(u,1.))+px*.45;
    t*=mix(vec3(1),tint*.8,smoothstep(w+aa,w-aa,abs(q.y-y))*smoothstep(1.,.75,u)*.72); }
  float in_=smoothstep(aa,-aa,d);
  // body: clear plasma, darker rim, grains, nucleus
  float rim=smoothstep(.20,.02,abs(d+.07)); vec2 gc=floor(q*6.),gf=fract(q*6.)-.5; float gh=hash(gc); float grain=step(.62,gh)*smoothstep(.34,.10,length(gf-(vec2(hash(gc+3.),hash(gc+7.))-.5)*.4))*.42;
  vec3 plasma=mix(vec3(1),tint,.42+.26*C.w+grain); t*=mix(vec3(1),plasma,in_); t*=mix(vec3(1),tint*.55,in_*rim*.78);
  float nuc=length((q-vec2(kind<.5?-.28:-.55,0))*vec2(1.,1.15))-(kind<.5?.30:.27); t*=mix(vec3(1),tint*.62,in_*smoothstep(.10,-.10,nuc)*.8);
  if(kind>.5&&C.z>0.){ float f=length(q-vec2(.22,.0))-.30*C.z; t*=mix(vec3(1),vec3(.22,.47,.55),in_*smoothstep(.12,-.1,f)*.75); }
  // eyes sit where the evolved eye points: sideways when it is wide, forward when it is narrow
  float a=clamp(B.w*.25,.12,1.45); vec2 e=kind<.5?vec2(cos(a)*.80,sin(a)*.70):vec2(mix(.35,1.18,cos(a)),sin(a)*.44+.05); vec2 m=vec2(q.x,abs(q.y));
  float ed=length(m-e)-(kind<.5?.20:.15); t=mix(t,vec3(.97),smoothstep(aa,-aa,ed-.055)*.9); t=mix(t,vec3(.07,.09,.09),smoothstep(aa,-aa,ed));
  o=vec4(t,1); }`)
function attribs(list, stride) {
  const va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b)
  let o = 0; list.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); gl.vertexAttribDivisor(i, 1); o += n })
  return { va, b }
}
const vPlant = attribs([3], 3), vBody = attribs([4, 4, 4], 12), vNone = gl.createVertexArray()
const plantBuf = new Float32Array(800 * 3), bodyBuf = new Float32Array(600 * 12)

// ---------- camera
let vw = 0, vh = 0, dpr = 1, base = 1
const cam = { x: W / 2, y: H / 2, z: 1 }, goal = { x: W / 2, y: H / 2, z: 1 }
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight
  for (const c of [cv, over]) { c.width = vw * dpr; c.height = vh * dpr }
  const o = $('otak'); if (o.clientWidth) { o.width = o.clientWidth * dpr; o.height = o.clientHeight * dpr }
  const old = base; base = Math.max(vw / W, vh / H); goal.z *= base / old; cam.z *= base / old
}
const toWorld = (sx, sy) => [cam.x + (sx - vw / 2) / cam.z, cam.y + (sy - vh / 2) / cam.z]
const toScreen = (x, y) => [vw / 2 + wrapD(x - cam.x, W) * cam.z, vh / 2 + wrapD(y - cam.y, H) * cam.z]

// ---------- follow one creature
function take(i) {
  follow = i; followId = world.id[i]; goal.z = Math.max(goal.z, base * 2.6); $('kartu').hidden = false; $('lepas').textContent = 'Lepas'
  $('siapa').textContent = world.kind[i] ? 'Pemangsa' : 'Mangsa'; resize()
}
function release() { follow = -1; goal.z = base; $('kartu').hidden = true }
function pick(x, y) {
  const [wx, wy] = toWorld(x, y); let best = -1, bd = Math.max(16, 14 / cam.z)
  for (let i = 0; i < world.max; i++) if (world.alive[i]) { const d = Math.hypot(wrapD(world.x[i] - wx, W), wrapD(world.y[i] - wy, H)); if (d < bd) { bd = d; best = i } }
  return best
}
function someone(kind) {
  // a grown one that has already proven itself, close to the middle of the view
  const m = world.members(kind).filter(i => i !== follow).sort((a, b) => score(b) - score(a)); if (m.length) take(m[Math.random() * Math.min(6, m.length) | 0])
}
const score = i => world.meals[i] + world.kids[i] * 4 - Math.hypot(wrapD(world.x[i] - cam.x, W), wrapD(world.y[i] - cam.y, H)) * .01
$('ikutMangsa').onclick = () => someone(PREY); $('ikutPemangsa').onclick = () => someone(PRED); $('lepas').onclick = release
const fingers = new Map(); let moved = 0, pinch = 0, mouse = null
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) moved = 0; pinch = 0 })
cv.addEventListener('pointermove', e => {
  mouse = [e.clientX, e.clientY]; const p = fingers.get(e.pointerId); if (!p) return
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; fingers.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy)
  if (fingers.size === 2) { const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(s / pinch, vw / 2, vh / 2); pinch = s; return }
  if (moved > 5) { if (follow >= 0) follow = -1, $('kartu').hidden = true; goal.x -= dx / cam.z; goal.y -= dy / cam.z; cam.x -= dx / cam.z; cam.y -= dy / cam.z }
})
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => {
  const tap = fingers.size === 1 && moved < 6 && k === 'pointerup'; fingers.delete(e.pointerId); pinch = 0
  if (tap) { const i = pick(e.clientX, e.clientY); if (i >= 0) take(i); else if (follow >= 0) release() }
})
cv.addEventListener('pointerleave', () => { mouse = null })
function zoom(f, x, y) {
  const z = clamp(goal.z * f, base, base * 9); if (follow < 0) { const k = 1 / goal.z - 1 / z; goal.x += (x - vw / 2) * k; goal.y += (y - vh / 2) * k } goal.z = z
}
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY) }, { passive: false })
addEventListener('keydown', e => {
  if (e.key === 'Escape') release()
  if (e.key === ' ' && !['BUTTON', 'INPUT'].includes(e.target.tagName)) { e.preventDefault(); $('jeda').click() }
})

// ---------- controls
let paused = calm, fast = false
const setPaused = p => { paused = p; $('jeda').textContent = p ? 'Putar' : 'Jeda' }
$('jeda').onclick = () => setPaused(!paused)
$('cepat').onclick = () => { fast = !fast; $('cepat').setAttribute('aria-pressed', fast) }
const sliders = [[$('zMangsa'), $('oMangsa')], [$('zPemangsa'), $('oPemangsa')]]
sliders.forEach(([input, out], k) => {
  input.max = eras.length - 1; input.value = era[k]
  const say = () => { const g = info.potret[+input.value].gen[k]; out.textContent = +input.value === 0 ? 'hari pertama' : `generasi ${num(g)}`; input.setAttribute('aria-valuetext', out.textContent) }
  say(); input.oninput = say; input.onchange = () => { era[k] = +input.value; populate() }
})

// ---------- drawing
const rings = []
function drain() {
  const ev = world.events
  for (let i = 0; i < ev.length; i += 3) { if (ev[i] === 1) catches.push(world.time); if (!fast && ev[i] === 1) rings.push({ x: ev[i + 1], y: ev[i + 2], t: 0 }) }
  ev.length = 0; while (catches.length && catches[0] < world.time - 3600) catches.shift()
}
function drawBodies(al) {
  let n = 0
  for (let i = 0; i < world.max; i++) if (world.alive[i]) {
    const K = KIND[world.kind[i]], o = n++ * 12, grown = Math.min(1, .55 + world.age[i] / 900)
    bodyBuf[o] = prevX[i] + wrapD(world.x[i] - prevX[i], W) * al; bodyBuf[o + 1] = prevY[i] + wrapD(world.y[i] - prevY[i], H) * al
    bodyBuf[o + 2] = mix(prevA[i], world.a[i], al); bodyBuf[o + 3] = 0
    bodyBuf[o + 4] = world.kind[i]; bodyBuf[o + 5] = K.r * 1.25 * grown; bodyBuf[o + 6] = world.hue[i]; bodyBuf[o + 7] = world.fov[i]
    bodyBuf[o + 8] = world.v[i] / K.v; bodyBuf[o + 9] = phase[i]; bodyBuf[o + 10] = world.digest[i] / 70; bodyBuf[o + 11] = clamp(world.e[i] / K.birth, 0, 1)
  }
  return n
}
const use = p => { gl.useProgram(p.p); gl.uniform2f(p.u.uCam, cam.x, cam.y); gl.uniform2f(p.u.uHalf, cv.width / 2, cv.height / 2); gl.uniform1f(p.u.uZoom, cam.z * dpr) }
const CH = ['#5f7a1c', '#0b7199', '#b0432a']
function drawEye(i, x, y, a) {
  const fov = world.fov[i], R = reach(fov) * cam.z, [sx, sy] = toScreen(x, y), o = i * NIN
  for (let s = 0; s < SECTORS; s++) {
    const a0 = a - fov / 2 + fov * s / SECTORS, a1 = a0 + fov / SECTORS
    let ch = -1, v = 0; for (let c = 0; c < 3; c++) if (world.inp[o + s * 3 + c] > v) { v = world.inp[o + s * 3 + c]; ch = c }
    ov.beginPath(); ov.moveTo(sx, sy); ov.arc(sx, sy, R, a0, a1); ov.closePath()
    if (ch >= 0) { ov.globalAlpha = .10 + .34 * v; ov.fillStyle = CH[ch]; ov.fill() }
  }
  ov.globalAlpha = .55; ov.lineWidth = 1; ov.strokeStyle = '#17211c'; ov.beginPath()
  if (fov < 5.9) ov.moveTo(sx, sy); ov.arc(sx, sy, R, a - fov / 2, a + fov / 2); if (fov < 5.9) ov.closePath(); ov.stroke(); ov.globalAlpha = 1
}
function drawBrain(i) {
  const c = $('otak'), g = c.getContext('2d'), w = c.width / dpr, h = c.height / dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
  const W0 = i * NW, ins = [], hs = [], outs = [[w - 12, h * .32], [w - 12, h * .68]]
  for (let s = 0; s < SECTORS; s++) for (let k = 0; k < 3; k++) ins.push([10 + k * 13, 10 + (h - 20) * (s + .5) / SECTORS])
  for (let j = 0; j < HID; j++) hs.push([w * .56, 10 + (h - 20) * (j + .5) / HID])
  g.lineWidth = 1
  const wire = (a, b, v, scale) => { const m = Math.min(1, Math.abs(v) * scale); if (m < .05) return; g.globalAlpha = m * .8; g.strokeStyle = v > 0 ? '#17211c' : '#b0432a'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke() }
  for (let j = 0; j < HID; j++) for (let s = 0; s < SECTORS * 3; s++) { const v = world.inp[i * NIN + s]; if (v) wire(ins[s], hs[j], v * world.w[W0 + j * NIN + s], .55) }
  for (let o = 0; o < 2; o++) for (let j = 0; j < HID; j++) wire(hs[j], outs[o], world.hid[i * HID + j] * world.w[W0 + NIN * HID + o * (HID + 1) + j], .5)
  g.globalAlpha = 1
  const dot = (p, r, v, col) => { g.beginPath(); g.arc(...p, r, 0, TAU); g.fillStyle = '#eef3eb'; g.fill(); g.globalAlpha = clamp(Math.abs(v), 0, 1); g.fillStyle = col; g.fill(); g.globalAlpha = .6; g.strokeStyle = col; g.stroke(); g.globalAlpha = 1 }
  ins.forEach((p, s) => dot(p, 4, world.inp[i * NIN + s] * 1.4, CH[s % 3])); hs.forEach((p, j) => dot(p, 5, world.hid[i * HID + j], world.hid[i * HID + j] > 0 ? '#17211c' : '#b0432a'))
  dot(outs[0], 7, world.turn[i], '#17211c'); dot(outs[1], 7, world.push[i], '#17211c')
  g.fillStyle = '#46544c'; g.font = '12px "Avenir Next", sans-serif'; g.textAlign = 'right'
  g.fillText(Math.abs(world.turn[i]) < .2 ? 'lurus' : world.turn[i] < 0 ? 'belok kiri' : 'belok kanan', w - 24, outs[0][1] - 10); g.fillText(world.push[i] > .5 ? 'ngebut' : world.push[i] > .15 ? 'jalan' : 'diam', w - 24, outs[1][1] + 20)
}
let last = performance.now(), bank = 0, tick = 0, gone = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(.05, (now - last) / 1000); last = now
  let steps = 0
  if (!paused) { bank += dt * 60 * (fast ? 30 : 1); steps = Math.floor(bank); bank -= steps; const t0 = performance.now()
    for (let s = 0; s < steps; s++) {
      if (s === steps - 1) { prevX.set(world.x); prevY.set(world.y); prevA.set(world.a) }
      world.step(); hunters += (world.count[1] - hunters) / 1200; if (follow >= 0 && world.id[follow] !== followId) break
      if (performance.now() - t0 > 9) { bank = 0; break }
    }
    for (let i = 0; i < world.max; i++) phase[i] += world.v[i] * dt * 6 + dt * 1.2 }
  drain(); const al = paused ? 1 : bank
  let fx = 0, fy = 0
  if (follow >= 0) {
    const i = follow; fx = prevX[i] + wrapD(world.x[i] - prevX[i], W) * al; fy = prevY[i] + wrapD(world.y[i] - prevY[i], H) * al
    if (!world.alive[i] || world.id[i] !== followId) {
      if (!gone) { gone = now; const same = world.id[i] === followId; $('riwayat').textContent = same && world.e[i] <= 0 ? 'Mati kelaparan.' : same && world.age[i] > KIND[world.kind[i]].life ? 'Mati karena tua.' : same && !world.kind[i] ? 'Tertangkap pemangsa.' : 'Sudah mati.' }
      if (now - gone > 2600) { gone = 0; release() }
    } else { gone = 0; goal.x = fx; goal.y = fy }
  }
  const ease = 1 - Math.exp(-dt * 7)
  cam.z = mix(cam.z, goal.z, ease); cam.x += wrapD(goal.x - cam.x, W) * ease; cam.y += wrapD(goal.y - cam.y, H) * ease
  gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND); use(pBack); gl.bindVertexArray(vNone); gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO) // light passes through every body in its way
  let m = 0; for (let i = 0; i < world.px.length; i++) if (world.pOn[i]) { plantBuf[m * 3] = world.px[i]; plantBuf[m * 3 + 1] = world.py[i]; plantBuf[m++ * 3 + 2] = i }
  use(pPlant); gl.bindVertexArray(vPlant.va); gl.bindBuffer(gl.ARRAY_BUFFER, vPlant.b); gl.bufferData(gl.ARRAY_BUFFER, plantBuf.subarray(0, m * 3), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m)
  const n = drawBodies(al); use(pBody); gl.bindVertexArray(vBody.va); gl.bindBuffer(gl.ARRAY_BUFFER, vBody.b); gl.bufferData(gl.ARRAY_BUFFER, bodyBuf.subarray(0, n * 12), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  ov.setTransform(dpr, 0, 0, dpr, 0, 0); ov.clearRect(0, 0, vw, vh)
  for (let k = rings.length - 1; k >= 0; k--) {
    const r = rings[k]; r.t += dt * 2.2; if (r.t > 1) { rings.splice(k, 1); continue }
    const [x, y] = toScreen(r.x, r.y); ov.globalAlpha = (1 - r.t) * .7; ov.strokeStyle = '#b0432a'; ov.lineWidth = 1.5
    ov.beginPath(); ov.arc(x, y, (9 + 11 * r.t) * cam.z, 0, TAU); ov.stroke(); ov.globalAlpha = 1
  }
  if (follow >= 0 && !gone) { drawEye(follow, fx, fy, mix(prevA[follow], world.a[follow], al)); drawBrain(follow) }
  if (now - tick > 250) {
    tick = now; const ran = Math.min(3600, world.time)
    $('isi').textContent = `${num(world.count[0])} mangsa, ${num(world.count[1])} pemangsa` + (ran > 600 ? `. Tiap pemangsa menangkap ${num(Math.round(catches.length / ran * 3600 / hunters))} mangsa per menit.` : '')
    if (follow >= 0 && !gone) { const i = follow; $('riwayat').textContent = `Generasi ${num(world.gen[i])}, umur ${Math.round(world.age[i] / 60)} detik, makan ${world.meals[i]} kali, anak ${world.kids[i]}.`; $('mata').textContent = `Matanya melihat ${Math.round(world.fov[i] * 180 / Math.PI)} derajat, sejauh ${Math.round(reach(world.fov[i]) / (KIND[world.kind[i]].r * 2))} kali panjang badan.` }
    if (mouse && !fingers.size) cv.classList.toggle('kena', pick(...mouse) >= 0)
  }
}
addEventListener('resize', resize)
resize(); cam.z = goal.z = base; populate(); setPaused(paused); requestAnimationFrame(frame)
window.makhluk = { get world() { return world }, cam, goal, take, someone, populate, era, eras, info, get follow() { return follow }, setPaused }
