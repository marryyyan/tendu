// 3D-Tänzerin: Posen werden als Weltrichtungen beschrieben (siehe exercises.js) und hier auf das Skelett gerechnet.
// Achsen: y = oben, z = Blickrichtung der Tänzerin, x = ihre linke Seite. Einheit: Meter.
import * as T from './vendor/three.module.min.js';
const V = (a) => new T.Vector3(a[0], a[1], a[2]);
const Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function basis(up, front) { // Rotation mit y=up, z≈front
  const y = up.clone().normalize();
  let z = front.clone().addScaledVector(y, -front.dot(y));
  if (z.lengthSq() < 1e-5) z = Math.abs(y.y) > .9 ? Z.clone() : Y.clone().addScaledVector(y, -y.y);
  z.normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z));
}
const perp = (v, axis) => v.clone().addScaledVector(axis, -v.dot(axis));

const same = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);
export function mix(a, b, t) {
  if (a === undefined) return b;
  if (b === undefined) return a;
  if (!same(a, b)) return t < .5 ? a : b;
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((x, i) => mix(x, b[i], t));
  if (typeof a === 'object') { const o = {}; for (const k in { ...a, ...b }) o[k] = mix(a[k], b[k], t); return o; }
  return t < .5 ? a : b;
}
const flip = (o) => {
  const r = {};
  for (const k in o) r[k] = Array.isArray(o[k]) ? [-o[k][0], ...o[k].slice(1)]
    : k === 'on' ? o[k].replace(/[LR]$/, (c) => (c === 'L' ? 'R' : 'L')) : o[k];
  return r;
};
export function normalize(p) {
  const s = { ...p }, side = (a, c) => (a.on && /^(toe|knee|ankle|elbow|shinmid|thighmid|hand)$/.test(a.on) ? { ...a, on: a.on + c } : a);
  if (p.LR) { s.L = p.L || p.LR; s.R = p.R || flip(p.LR); }
  if (p.lr) { s.l = p.l || side(p.lr, 'L'); s.r = p.r || side(flip(p.lr), 'R'); }
  s.p = p.p || [[0, 1, 0], [0, 0, 1]]; s.c = p.c || s.p; s.h = p.h || s.c;
  const leg = { t: [0, -1, 0], f: [.2, 0, 1] };
  s.L = s.L || leg; s.R = s.R || flip(leg);
  s.l = s.l || { u: [.18, -1, 0], f: [.1, -1, .12] }; s.r = s.r || flip(s.l);
  delete s.LR; delete s.lr;
  return s;
}

export async function loadBody(base = './') {
  const meta = await fetch(base + 'body.json').then((r) => r.json()), bin = Uint8Array.from(atob(meta.b64), (c) => c.charCodeAt(0)).buffer;
  const { n, t } = meta, g = new T.BufferGeometry();
  const q = new Int16Array(bin, 0, n * 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 19000;
  let o = n * 6;
  const mk = new Int8Array(bin, o, n * 3); o += n * 3;
  const c8 = new Uint8Array(bin, o, n * 3); o += n * 3;
  const si = new Uint8Array(bin, o, n * 4); o += n * 4;
  const sw = new Uint8Array(bin, o, n * 4); o += n * 4; o += o % 2;
  const col = new Float32Array(n * 3), c = new T.Color();
  for (let i = 0; i < n; i++) { c.setRGB(c8[i * 3] / 255, c8[i * 3 + 1] / 255, c8[i * 3 + 2] / 255, T.SRGBColorSpace); c.toArray(col, i * 3); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setAttribute('mask', new T.BufferAttribute(mk, 3, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(bin, o, t * 3), 1));
  g.computeVertexNormals();
  // Seite (1 links, 2 rechts, 0 Rumpf), Arm oder Bein, Kopf: für die Farbflächen im Papierschnitt
  const part = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { let m = 0; for (let k = 1; k < 4; k++) if (sw[i * 4 + k] > sw[i * 4 + m]) m = k; const b = meta.bones[si[i * 4 + m]], a = /^(armB|fore|hand|fing|thumb)/.test(b), l = /^(thigh|shin|foot|toes)/.test(b); if (a || l) part[i * 3] = b.endsWith('L') ? 1 : 2; part[i * 3 + 1] = a ? 1 : 0; part[i * 3 + 2] = b === 'head' ? 1 : 0; }
  g.setAttribute('part', new T.BufferAttribute(part, 3));
  // Formziel "dome": das Längsgewölbe hebt sich, Ferse und Ballen bleiben am Boden
  const dome = new Float32Array(n * 3), fz = (s, k) => meta.joints[k + s][2];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (y > .11) continue;
    const s = x > 0 ? 'L' : 'R', a = fz(s, 'foot') - .015, b = fz(s, 'toes') - .005, t = (z - a) / (b - a);
    if (t > 0 && t < 1) dome[i * 3 + 1] = .017 * Math.sin(Math.PI * t) ** 1.5 * (1 - y / .11);
    if (z > a) dome[i * 3 + 2] = -.012 * Math.min(1, (z - a) / (b - a)) * (1 - y / .11);
  }
  g.morphAttributes.position = [new T.BufferAttribute(dome, 3)]; g.morphTargetsRelative = true;
  const J = {}; for (const k in meta.joints) J[k] = V(meta.joints[k]);
  J.root = J.thighAL.clone().add(J.thighAR).multiplyScalar(.5);
  return { g, J, bones: meta.bones, pos, si, sw, n };
}

export class Dancer {
  constructor(body) {
    Object.assign(this, body);
    this.Q = {}; this.P = {};
    this.list = this.bones.map((b) => { const o = new T.Bone(); o.name = b; return o; });
    const inv = this.bones.map((b) => new T.Matrix4().makeTranslation(-this.J[b].x, -this.J[b].y, -this.J[b].z));
    this.far = { value: new T.Vector4() }; // Abdunkelung der hinteren Gliedmaßen: Bein links, Bein rechts, Arm links, Arm rechts
    this.form = { value: 0 }; // zweite Tonfläche, nur für Nahaufnahmen der Füße
    this.mesh = new T.SkinnedMesh(this.g, this.paper(false)); this.edge = new T.SkinnedMesh(this.g, this.paper(true)); this.edge.frustumCulled = false;
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.bind(new T.Skeleton(this.list, inv), new T.Matrix4());
    this.edge.bind(this.mesh.skeleton, new T.Matrix4());
    this.group = new T.Group(); this.group.add(this.mesh, this.edge, ...this.list);
    const J = this.J;
    for (const s of 'LR') {
      const up = J['foreA' + s].clone().sub(J['armA' + s]), fo = J['hand' + s].clone().sub(J['foreA' + s]);
      const palm = new T.Vector3().crossVectors(J['index' + s].clone().sub(J['hand' + s]), J['pinky' + s].clone().sub(J['hand' + s])).normalize();
      if (s === 'L') palm.negate();
      const hd = J['fing' + s].clone().sub(J['hand' + s]).normalize();
      this['r' + s] = { ud: up.clone().normalize(), ul: up.length(), us: perp(fo, up.clone().normalize()).normalize(), fd: fo.clone().normalize(), fl: fo.length(), palm, hd,
        td: J['shin' + s].clone().sub(J['thighA' + s]).normalize(), tl: J['shin' + s].distanceTo(J['thighA' + s]),
        sd: J['foot' + s].clone().sub(J['shin' + s]).normalize(), sl: J['foot' + s].distanceTo(J['shin' + s]),
        ff: new T.Vector3(J['toes' + s].x - J['foot' + s].x, 0, J['toes' + s].z - J['foot' + s].z).normalize() };
    }
  }
  paper(edge) { // Papierschnitt: flache Farben. edge = schmale dunklere Schnittkante hinter jeder Form
    const m = new T.MeshBasicMaterial({ vertexColors: true, side: edge ? T.BackSide : T.FrontSide });
    const col = (h) => { const k = new T.Color(h); return `vec3(${[k.r, k.g, k.b].map((x) => x.toFixed(4)).join()})`; };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { far: this.far, form: this.form });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mask, part; varying vec3 vMask, vPart; varying float vLight;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvMask = mask; vPart = part; ${edge ? 'transformed += normal * .0032;' : ''}`)
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvLight = dot(normalize(objectNormal), normalize(vec3(-.3, 1., .35)));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMask, vPart; varying float vLight; uniform vec4 far; uniform float form;').replace('#include <color_fragment>', `
        vec3 q = vColor.rgb, w = fwidth(vMask) + .004, k = smoothstep(-w, w, vMask);
        vec3 f = mix(${col('#e8a583')}, ${col('#ffc9b8')}, vPart.z > .5 ? 0. : smoothstep(.72, .86, q.b / max(q.g, .001)));
        f = mix(f, ${col('#ff7a2f')}, k.z); f = mix(f, ${col('#2a1650')}, k.y); f = mix(f, ${col('#4a2391')}, k.x);
        float d = vPart.x < .5 ? 0. : vPart.y > .5 ? (vPart.x < 1.5 ? far.z : far.w) : (vPart.x < 1.5 ? far.x : far.y);
        f = mix(f, ${col('#a24f6e')}, d * .3);
        f = mix(f, ${col('#a24f6e')}, form * .22 * (1. - smoothstep(.1, .1 + fwidth(vLight), vLight)));
        ${edge ? `f = mix(f, ${col('#7a2f5a')}, .5);` : ''}
        diffuseColor.rgb = f;`);
    };
    m.customProgramCacheKey = () => `papier${edge}`;
    return m;
  }
  light(dir) { // dir: Richtung zur Kamera. Nur bei seitlichem Blick gibt es ein hinteres Bein und einen hinteren Arm
    const f = (q) => { const d = new T.Vector3(1, 0, 0).applyQuaternion(q).dot(dir), s = clamp((Math.abs(d) - .5) / .2, 0, 1); return d > 0 ? [0, s] : [s, 0]; };
    this.far.value.set(...f(this.Q.pelvis), ...f(this.Q.chest));
  }
  child(b, parent) { this.P[b] = this.J[b].clone().sub(this.J[parent]).applyQuaternion(this.Q[parent]).add(this.P[parent]); return this.P[b]; }
  at(name, parent) { return this.J[name].clone().sub(this.J[parent]).applyQuaternion(this.Q[parent]).add(this.P[parent]); }
  aim(rd, rs, d, s) { // dreht Ruherichtung rd auf d, Nebenrichtung rs auf s
    return basis(d, s).multiply(basis(rd, rs).invert());
  }
  ik(from, to, a, b, pole) {
    const d = to.clone().sub(from), L = clamp(d.length(), .05, (a + b) * .9995); d.normalize();
    let k = perp(pole, d); if (k.lengthSq() < 1e-5) k = perp(Z, d); k.normalize();
    const cos = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sin = Math.sqrt(1 - cos * cos);
    const u = d.clone().multiplyScalar(cos).addScaledVector(k, sin);
    const mid = from.clone().addScaledVector(u, a);
    return [u, from.clone().addScaledVector(d, L).sub(mid).normalize()];
  }
  leg(s, L) {
    const r = this['r' + s], { Q, P } = this, hip = this.child('thighA' + s, 'pelvis');
    const pf = Z.clone().applyQuaternion(Q.pelvis);
    let t, sh;
    if (L.a) { const tgt = V(L.a); [t, sh] = this.ik(hip, tgt, r.tl, r.sl, L.k ? V(L.k) : pf); }
    else { t = V(L.t).normalize(); sh = V(L.s || L.t).normalize(); }
    // Kniescheibe
    const carry = new T.Quaternion().setFromUnitVectors(r.td.clone().applyQuaternion(Q.pelvis), t);
    let knee = Z.clone().applyQuaternion(Q.pelvis).applyQuaternion(carry);
    const bend = perp(sh, t).negate();
    if (L.k && !L.a) knee = V(L.k); else if (L.k && bend.length() < .2) knee = V(L.k);
    if (bend.length() > .12) knee.normalize().multiplyScalar(Math.max(0, .25 - bend.length())).add(bend.multiplyScalar(3));
    knee = perp(knee, t).normalize();
    const full = this.aim(r.td, Z, t, knee), base = carry.multiply(Q.pelvis);
    Q['thighA' + s] = base.slerp(full, .55); this.child('thighB' + s, 'thighA' + s); Q['thighB' + s] = full;
    P['shin' + s] = hip.clone().addScaledVector(t, r.tl);
    const kn2 = knee.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(t, sh));
    const kS = perp(bend.lengthSq() > .02 ? t.clone().multiplyScalar(1).add(kn2.clone().multiplyScalar(.001)) : kn2, sh);
    const front = kS.lengthSq() > .02 && bend.lengthSq() > .02 ? kS.normalize() : perp(kn2, sh).normalize();
    Q['shin' + s] = this.aim(r.sd, Z, sh, front);
    P['foot' + s] = P['shin' + s].clone().addScaledVector(sh, r.sl);
    let F, U;
    const f = L.f ?? 1;
    if (Array.isArray(f)) { F = V(f).normalize(); U = L.fu ? V(L.fu) : (Math.abs(F.y) > .8 ? front : Y.clone()); }
    else { const a = (f * 78 - 4) * Math.PI / 180; F = front.clone().multiplyScalar(Math.cos(a)).addScaledVector(sh, Math.sin(a)); U = sh.clone().multiplyScalar(-Math.cos(a)).addScaledVector(front, Math.sin(a)); }
    Q['foot' + s] = this.aim(Y, r.ff, U.clone().addScaledVector(F, -U.dot(F)), F);
    this.child('toes' + s, 'foot' + s);
    const ax = new T.Vector3().crossVectors(U, F).normalize();
    const toe = L.toe ?? (typeof f === 'number' ? f * 22 : 0);
    Q['toes' + s] = new T.Quaternion().setFromAxisAngle(ax, toe * Math.PI / 180).multiply(Q['foot' + s]);
  }
  arm(s, A) {
    const r = this['r' + s], { Q, P, J } = this, sg = s === 'L' ? 1 : -1;
    this.child('clav' + s, 'chest'); Q['clav' + s] = Q.chest.clone();
    let sh = this.at('armA' + s, 'chest');
    const tgt = A.to || A.on ? (A.on ? this.anchor(A.on) : new T.Vector3()).add(V(A.to || [0, 0, 0])) : null;
    const d0 = tgt ? tgt.clone().sub(sh).normalize() : V(A.u).normalize();
    const loc = d0.clone().applyQuaternion(Q.chest.clone().invert());
    const lift = clamp((Math.acos(clamp(-loc.y, -1, 1)) * 180 / Math.PI - 55) / 125, 0, 1) * 30 * (A.shrug ?? 1);
    const e = new T.Quaternion().setFromAxisAngle(Z, sg * lift * Math.PI / 180);
    const pr = new T.Quaternion().setFromAxisAngle(Y, -sg * clamp(loc.z, -.6, 1) * 14 * Math.PI / 180);
    Q['clav' + s] = Q.chest.clone().multiply(pr).multiply(e);
    this.child('armA' + s, 'clav' + s); sh = P['armA' + s];
    let u, f;
    if (tgt) [u, f] = this.ik(sh, tgt, r.ul, r.fl, A.k ? V(A.k) : V([sg * .4, -.3, -1]).applyQuaternion(Q.chest));
    else { u = V(A.u).normalize(); f = V(A.f || A.u).normalize(); }
    const base = new T.Quaternion().setFromUnitVectors(r.ud.clone().applyQuaternion(Q['clav' + s]), u).multiply(Q['clav' + s]);
    const b = perp(f, u);
    let sec = r.us.clone().applyQuaternion(base);
    if (A.in) sec = V(A.in);
    sec.multiplyScalar(Math.max(0, .3 - b.length())).add(b.clone().multiplyScalar(3));
    sec = perp(sec, u).normalize();
    const full = this.aim(r.ud, r.us, u, sec);
    Q['armA' + s] = base.slerp(full, .5); this.child('armB' + s, 'armA' + s); Q['armB' + s] = full;
    P['foreA' + s] = sh.clone().addScaledVector(u, r.ul);
    const carry = new T.Quaternion().setFromUnitVectors(r.fd.clone().applyQuaternion(full), f).multiply(full);
    Q['foreA' + s] = carry;
    P['hand' + s] = P['foreA' + s].clone().addScaledVector(f, r.fl);
    let hq = carry.clone();
    if (A.p || A.d) {
      const d = A.d ? V(A.d).normalize() : r.hd.clone().applyQuaternion(carry);
      const p = A.p ? V(A.p) : r.palm.clone().applyQuaternion(carry);
      hq = this.aim(r.hd, r.palm, d, p);
    }
    Q['hand' + s] = hq;
    const swing = new T.Quaternion().setFromUnitVectors(r.fd.clone().applyQuaternion(hq), f).multiply(hq); // nur Drehanteil
    Q['foreB' + s] = carry.clone().slerp(swing, .6); this.child('foreB' + s, 'foreA' + s);
    Q['foreA' + s] = carry.clone().slerp(swing, .15);
    const ax = new T.Vector3().crossVectors(r.hd, r.palm).normalize().applyQuaternion(hq);
    const flat = A.p && A.d && A.p[1] === -1 && Math.abs(A.d[1]) < .15;
    const curl = (A.curl ?? (flat ? -13 : 0)) * Math.PI / 180;
    this.child('fing' + s, 'hand' + s); Q['fing' + s] = new T.Quaternion().setFromAxisAngle(ax, curl).multiply(hq);
    this.child('thumb' + s, 'hand' + s); Q['thumb' + s] = new T.Quaternion().setFromAxisAngle(ax, curl * .4).multiply(hq);
  }
  anchor(n) {
    const m = { knee: 'shin', ankle: 'foot', elbow: 'foreA' }, s = n.slice(-1), k = n.slice(0, -1);
    if (k === 'toe') return this.at('toesT' + s, 'toes' + s);
    if (k === 'shinmid') return this.P['shin' + s].clone().lerp(this.P['foot' + s], .5);
    if (k === 'thighmid') return this.P['thighA' + s].clone().lerp(this.P['shin' + s], .55);
    return (this.P[(m[k] || k) + s] || this.P[n]).clone();
  }
  skin(from, bonesOnly, pts) { // tiefster Punkt der (Teil-)Haut
    const { pos, si, sw, n, bones, J, Q, P } = this;
    const M = bones.map((b) => Q[b] && P[b] ? new T.Matrix4().compose(P[b], Q[b], new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(-J[b].x, -J[b].y, -J[b].z)).elements : null);
    const box = new T.Box3(), v = new T.Vector3();
    for (let i = 0; i < n; i += from) {
      if (bonesOnly && !bonesOnly.has(si[i * 4])) continue;
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = 0, b = 0, c = 0, ok = 1;
      for (let k = 0; k < 4; k++) {
        const w = sw[i * 4 + k] / 255; if (!w) continue; const m = M[si[i * 4 + k]]; if (!m) { ok = 0; break; }
        a += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); b += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); c += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
      }
      if (ok) { box.expandByPoint(v.set(a, b, c)); if (pts) pts.push(v.clone()); }
    }
    return box;
  }
  pose(p) {
    this.mesh.morphTargetInfluences[0] = this.edge.morphTargetInfluences[0] = p.dome || 0;
    const { Q, P } = this; for (const k in Q) delete Q[k]; for (const k in P) delete P[k];
    const q = (a) => basis(V(a[0]), V(a[1]));
    Q.pelvis = q(p.p); Q.chest = q(p.c); Q.head = q(p.h);
    Q.spine1 = Q.pelvis.clone().slerp(Q.chest, .4); Q.spine2 = Q.pelvis.clone().slerp(Q.chest, .75); Q.neck = Q.chest.clone().slerp(Q.head, .5);
    const root = V([p.x || 0, p.y ?? 1, p.z || 0]);
    const run = () => {
      P.pelvis = this.J.pelvis.clone().sub(this.J.root).applyQuaternion(Q.pelvis).add(root);
      this.child('spine1', 'pelvis'); this.child('spine2', 'spine1'); this.child('chest', 'spine2'); this.child('neck', 'chest'); this.child('head', 'neck');
      this.leg('L', p.L); this.leg('R', p.R);
    };
    run();
    if (p.y === undefined) {
      this.low = this.low || new Set(this.bones.map((b, i) => (/clav|arm|fore|hand|fing|thumb/.test(b) ? -1 : i)));
      root.y -= this.skin(4, this.low).min.y - (p.lift || 0); run();
    }
    this.arm('L', p.l); this.arm('R', p.r);
    this.bones.forEach((b, i) => { this.list[i].position.copy(P[b]); this.list[i].quaternion.copy(Q[b]); });
  }
}

// ---------- Bühne ----------
const mat = (c) => new T.MeshLambertMaterial({ color: c }), flat = (c) => new T.MeshBasicMaterial({ color: c });
function rod(a, b, r, m) {
  const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 20), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); o.castShadow = true; return o;
}
const WOOD = '#d79a63', STEEL = '#a99fc4';
function buildProp([k, o = {}]) {
  const g = new T.Group();
  if (k === 'barre') { // längs x (oder z mit along:'z')
    const h = o.h || 1.02, w = o.w || .85, c = V([o.x || 0, 0, o.z || 0]), d = o.along === 'z' ? Z : new T.Vector3(1, 0, 0);
    const A = c.clone().addScaledVector(d, -w), B = c.clone().addScaledVector(d, w);
    g.add(rod(A.clone().setY(h), B.clone().setY(h), .022, flat(WOOD)));
    for (const e of [A, B]) { const i = e.clone().lerp(c, .12); g.add(rod(i.clone().setY(0), i.clone().setY(h), .014, flat(STEEL))); const s = o.along === 'z' ? new T.Vector3(1, 0, 0) : Z; g.add(rod(i.clone().addScaledVector(s, -.2).setY(.014), i.clone().addScaledVector(s, .2).setY(.014), .014, flat(STEEL))); }
  } else if (k === 'box') {
    const m = new T.Mesh(new T.BoxGeometry(...o.s), mat(o.c || '#6d4aa8')); m.position.set(...o.at); m.castShadow = m.receiveShadow = true; g.add(m);
  } else if (k === 'wall') {
    const m = new T.Mesh(new T.BoxGeometry(...(o.s || [1.7, 1.9, .04])), flat('#cfc2ea')); m.position.set(...o.at); m.receiveShadow = true; g.add(m);
  } else if (k === 'chair') {
    const m = mat(WOOD), [x, z] = o.at, h = .45, w = .21; const s = new T.Mesh(new T.BoxGeometry(.44, .035, .42), m); s.position.set(x, h - .018, z); s.castShadow = s.receiveShadow = true; g.add(s);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(rod(V([x + a * w * .92, 0, z + b * w * .9]), V([x + a * w * .92, h, z + b * w * .9]), .016, m));
  } else if (k === 'mat') {
    const m = new T.Mesh(new T.BoxGeometry(...(o.s || [.7, .012, 1.9])), flat('#cdbcf0')); m.position.set(o.x || 0, -.006, o.z || 0); m.receiveShadow = true; g.add(m);
  } else if (k === 'towel') { const m = new T.Mesh(new T.BoxGeometry(...o.s), flat('#fff3ee')); m.position.set(...o.at); m.receiveShadow = true; g.add(m);
  } else if (k === 'ball') { const m = new T.Mesh(new T.SphereGeometry(o.r, 32, 24), flat('#6d4aa8')); m.position.set(...o.at); m.castShadow = true; g.add(m); }
  return g;
}
export class Stage {
  constructor(canvas, body, { px = Math.min(2, devicePixelRatio || 1), keep = false } = {}) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: keep });
    this.r.setPixelRatio(px); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.r.toneMapping = T.NoToneMapping;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, .1, 30);
    this.d = new Dancer(body); this.scene.add(this.d.group);
    this.scene.add(new T.HemisphereLight('#fff3ee', '#c3a6cc', 1.9));
    const k = this.key = new T.DirectionalLight('#fff4ea', 2.5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024);
    Object.assign(k.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 8 }); k.shadow.bias = -.0006; k.shadow.normalBias = .012; k.shadow.radius = 2;
    const rim = this.rim = new T.DirectionalLight('#ffc9d2', 1.1);
    this.scene.add(k, k.target, rim, rim.target);
    const fl = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ color: '#2a1650', opacity: .13 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -.001; fl.receiveShadow = true; this.scene.add(fl);
    this.props = new T.Group(); this.scene.add(this.props); this.band = null;
    this.yaw = 0; this.pitch = 0; this.canvas = canvas;
  }
  set(ex) { // ex: {pose, from, props, cam:[az,el], band}
    this.b = normalize(ex.pose); this.a = ex.from ? normalize({ ...ex.pose, ...ex.from }) : this.b;
    this.ex = ex; this.props.clear(); (ex.props || []).forEach((p) => this.props.add(buildProp(p)));
    const box = new T.Box3(), only = ex.focus === 'feet' ? new Set(this.d.bones.map((b, i) => (/foot|toes|shin/.test(b) ? i : -1))) : null; this.pts = []; for (const p of [this.a, this.b]) { this.d.pose(p); box.union(this.d.skin(only ? 5 : 23, only, this.pts)); }
    this.box = box; this.yaw = this.pitch = 0; this.view(); return this;
  }
  view(w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height) {
    if (this.w !== w || this.h !== h) { this.r.setSize(w, h, false); this.w = w; this.h = h; }
    if (!this.box) return;
    const [az, el] = this.ex.cam || [35, 8], a = (az + this.yaw) * Math.PI / 180, e = clamp(el + this.pitch, 2, 75) * Math.PI / 180;
    const c = this.box.getCenter(new T.Vector3()), dir = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    this.cam.aspect = w / h; this.cam.position.copy(c).add(dir); this.cam.lookAt(c); this.cam.updateProjectionMatrix();
    const x = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 0), y = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 1);
    const ty = Math.tan(this.cam.fov * Math.PI / 360), tx = ty * w / h, eye = c.clone();
    let D = 4; // Bildausschnitt eng um den Körper legen
    for (let k = 0; k < 5; k++) {
      let L = 9, R = -9, B = 9, U = -9;
      for (const q of this.pts) { const p = q.clone().sub(eye), z = D - p.dot(dir), a = p.dot(x) / z, b = p.dot(y) / z; L = Math.min(L, a); R = Math.max(R, a); B = Math.min(B, b); U = Math.max(U, b); }
      eye.addScaledVector(x, (L + R) / 2 * D).addScaledVector(y, (U + B) / 2 * D);
      D = clamp(D * Math.max((R - L) / 2 / tx, (U - B) / 2 / ty), 1, 14);
    }
    this.cam.position.copy(eye).addScaledVector(dir, D * (this.ex.zoom || 1.1));
    const l = (o, dx, dy, dz) => { o.position.copy(c).addScaledVector(x, dx).addScaledVector(dir, dz); o.position.y = c.y + dy; o.target.position.copy(c); };
    l(this.key, -2, 3.4, 2); l(this.rim, 2.4, 1.6, -2.2);
  }
  draw(t = 1) {
    this.d.pose(t >= 1 ? this.b : t <= 0 ? this.a : mix(this.a, this.b, t));
    if (this.band) { this.scene.remove(this.band); this.band.geometry.dispose(); this.band = null; }
    if (this.ex.band) {
      const pts = this.ex.band.map((n) => (Array.isArray(n) ? this.d.anchor(n[0]).add(V(n[1])) : this.d.anchor(n)));
      const cv = new T.CatmullRomCurve3(pts, false, 'catmullrom', .15);
      this.band = new T.Mesh(new T.TubeGeometry(cv, 40, .011, 8), this.bm || (this.bm = flat('#d9480f'))); this.band.castShadow = true; this.scene.add(this.band);
    }
    this.d.light(this.cam.getWorldDirection(new T.Vector3()).negate()); this.d.form.value = this.ex.focus === 'feet' ? 1 : 0;
    this.r.render(this.scene, this.cam);
  }
}
