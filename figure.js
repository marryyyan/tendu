// 3D-Tänzerin: Posen werden als Weltrichtungen beschrieben (siehe exercises.js) und hier auf das Skelett gerechnet.
// Achsen: y = oben, z = Blickrichtung der Tänzerin, x = ihre linke Seite. Einheit: Meter.
import * as T from './vendor/three.module.min.js';
import { aus, farben } from './look.js';
import { GLSL_V, GLSL_F, uniforms, knoten } from './personen.js';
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
const ELTERN = { pelvis: '', spine1: 'pelvis', spine2: 'spine1', chest: 'spine2', neck: 'chest', head: 'neck', thighA: 'pelvis', thighB: 'thighA', shin: 'thighB', foot: 'shin', toes: 'foot', clav: 'chest', armA: 'clav', armB: 'armA', foreA: 'armB', foreB: 'foreA', hand: 'foreB', fing: 'hand', thumb: 'hand' };
const eltern = (b) => { if (b in ELTERN) return ELTERN[b]; const e = ELTERN[b.slice(0, -1)] ?? 'hand'; return e in ELTERN && /^(pelvis|spine\d|chest|neck|head)$/.test(e) ? e : e + b.slice(-1); };
const WEICH = new Set(['abrollen', 'quadausfall', 'ausfalldreh', 'ausfall', 'wade', 'schmetterling', 'kamel', 'puppy', 'penche', 'pendelvor', 'vierarabesque']); // passen im Aufbau, drehen sich dazwischen aber ruckartig
const passt = (a, b) => (a.y === undefined) === (b.y === undefined) && ['L', 'R', 'l', 'r'].every((g) => { const A = a[g], B = b[g]; return [...new Set([...Object.keys(A), ...Object.keys(B)])].every((k) => (A[k] !== undefined && B[k] !== undefined ? same(A[k], B[k]) && (typeof A[k] !== 'string' || A[k] === B[k]) : false)); });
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

const roh = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer, MORPH = ['dome', 'anmutL', 'anmutR', 'griffL', 'griffR'];
let netz; const koerper = {}; // Netz und Körper nur einmal laden
export async function loadBody(base = './', kennung = '') { // Körper mit den Farben und der Frisur der Auswahl (look.js)
  const l = aus(kennung), b = await (koerper[l.g] ||= laden(base, l.g).catch((e) => { delete koerper[l.g]; throw e; }));
  return { ...b, frisur: l.fr, person: farben(l) };
}
async function laden(base, id) {
  const hol = (f) => fetch(base + f).then((r) => r.json());
  const [meta, fig] = await Promise.all([netz ||= hol('body.json').catch((e) => { netz = null; throw e; }), hol(`figuren/${id}.json`)]), bin = roh(meta.b64), fb = roh(fig.b64);
  const { n, t } = meta, h = fig.h, pos = new Float32Array(n * 3), q = new Int16Array(fb, 0, n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 19000;
  const si = new Uint8Array(bin, 0, n * 4), sw = new Uint8Array(bin, n * 4, n * 4), gl = new Uint8Array(bin, n * 8, n * 4), ix = new Uint16Array(bin, n * 12, t * 3);
  const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(ix, 1));
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('glied', new T.BufferAttribute(gl, 4, true));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.computeVertexNormals();
  const D = Object.fromEntries(MORPH.map((k) => [k, new Float32Array(n * 3)]));
  // „dome“: das Längsgewölbe hebt sich, Ferse und Ballen bleiben am Boden
  const fz = (s, k) => fig.joints[k + s][2];
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (y > .11) continue;
    const s = x > 0 ? 'L' : 'R', a = fz(s, 'foot') - .015, b = fz(s, 'toes') - .005, t = (z - a) / (b - a);
    if (t > 0 && t < 1) D.dome[i * 3 + 1] = .017 * Math.sin(Math.PI * t) ** 1.5 * (1 - y / .11);
    if (z > a) D.dome[i * 3 + 2] = -.012 * Math.min(1, (z - a) / (b - a)) * (1 - y / .11);
  }
  // Hände: „anmut“ für die Ballett-Hand, „griff“ zum Festhalten
  let o = n * 6; const hv = new Uint16Array(fb, o, h); o += h * 2; const an = new Int16Array(fb, o, h * 3), gr = new Int16Array(fb, o + h * 6, h * 3);
  hv.forEach((v, i) => { const s = pos[v * 3] > 0 ? 'L' : 'R'; for (const k of [0, 1, 2]) { D['anmut' + s][v * 3 + k] = an[i * 3 + k] / 19000; D['griff' + s][v * 3 + k] = gr[i * 3 + k] / 19000; } });
  const N = g.attributes.normal.array, mn = MORPH.map((k) => { const q = new T.BufferGeometry(); q.setIndex(g.index); q.setAttribute('position', new T.BufferAttribute(pos.map((x, i) => x + D[k][i]), 3)); q.computeVertexNormals(); return new T.BufferAttribute(q.attributes.normal.array.map((x, i) => x - N[i]), 3); });
  g.morphAttributes.position = MORPH.map((k) => new T.BufferAttribute(D[k], 3)); g.morphAttributes.normal = mn; g.morphTargetsRelative = true;
  const J = {}; for (const k in fig.joints) J[k] = V(fig.joints[k]);
  J.root = J.thighAL.clone().add(J.thighAR).multiplyScalar(.5);
  return { id, g, J, bones: meta.bones, pos, si, sw, n, mass: fig.mass };
}

// Farben der Figur je Farbwelt: Trikot, Schuhe, Haare, Geräte, Matte, Wand, Band, Schatten
const LOOK = {
  lavendel: { trikot: '#4f2796', schuh: '#ff7a2f', geraet: '#6d4aa8', matte: '#ded2f2', wand: '#ddd3ee', band: '#ff7a2f', schatten: '#2a1650' },
  satin: { trikot: '#8a1f4b', schuh: '#ef9aa8', geraet: '#a8446a', matte: '#f6cdd4', wand: '#f1d3d8', band: '#d94f70', schatten: '#5a1230' },
  schwanensee: { trikot: '#1f3578', schuh: '#8db4ec', geraet: '#4668ad', matte: '#c6d8f2', wand: '#cfdcf0', band: '#3f73c8', schatten: '#14224d' },
  odile: { trikot: '#1b1a1b', bein: '#504c50', schuh: '#f58ab1', geraet: '#3a383a', matte: '#fafafa', wand: '#d6d4d5', band: '#ee4f8b', schatten: '#1b1a1b' } };
let look = LOOK.odile;

export class Dancer {
  constructor(body) {
    Object.assign(this, body);
    this.Q = {}; this.P = {};
    this.list = this.bones.map((b) => { const o = new T.Bone(); o.name = b; return o; });
    const inv = this.bones.map((b) => new T.Matrix4().makeTranslation(-this.J[b].x, -this.J[b].y, -this.J[b].z));
    this.mesh = new T.SkinnedMesh(this.g, new T.MeshPhysicalMaterial({ roughness: .62, sheen: .5, sheenRoughness: .5, sheenColor: new T.Color('#ffd9d0') }));
    this.stoff = uniforms(this);
    this.mesh.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.stoff); // Farben je Bildpunkt aus der Ruhelage: Kanten bleiben in jeder Größe scharf
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + GLSL_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position; vGl = glied;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + GLSL_F).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = farbeVon(vR);');
    };
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.bind(new T.Skeleton(this.list, inv), new T.Matrix4());
    this.group = new T.Group(); this.group.add(this.mesh, ...this.list);
    this.gummi = mat('#fff', .8); this.list[this.bones.indexOf('head')].add(knoten(this, this.gummi));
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
    const c = A.curl ?? 0, griff = flat ? 0 : clamp(c / 55, 0, 1), curl = (flat && A.curl === undefined ? -13 : c * .5) * Math.PI / 180, mi = this.mesh.morphTargetInfluences, k = s === 'L' ? 1 : 2;
    mi[k] = flat ? 0 : 1 - griff; mi[k + 2] = griff;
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
  // Passen Anfang und Ende nicht zusammen (Fuß mal am Boden, mal in der Luft), wird Gelenk für Gelenk überblendet
  merk() { const { P, Q } = this, r = { dome: this.mesh.morphTargetInfluences[0], o: {}, q: {}, P: {}, Q: {} }; for (const b of this.bones) { const e = eltern(b), i = e && Q[e].clone().invert(); r.P[b] = P[b].clone(); r.Q[b] = Q[b].clone(); r.o[b] = e ? P[b].clone().sub(P[e]).applyQuaternion(i) : P[b].clone(); r.q[b] = e ? i.multiply(Q[b]) : Q[b].clone(); } return r; }
  zwischen(a, b, t) {
    const { P, Q } = this; this.mesh.morphTargetInfluences[0] = a.dome + (b.dome - a.dome) * t;
    const setze = (k) => { if (P[k] && fertig.has(k)) return; const e = eltern(k), o = a.o[k].clone().lerp(b.o[k], t), q = a.q[k].clone().slerp(b.q[k], t); if (e) { setze(e); P[k] = o.applyQuaternion(Q[e]).add(P[e]); Q[k] = Q[e].clone().multiply(q); } else { P[k] = o; Q[k] = q; } fertig.add(k); }, fertig = new Set();
    this.bones.forEach(setze);
    // Was am Boden stehen bleibt, rutscht nicht: Der Körper richtet sich nach dem ruhigsten Punkt
    let halt = '', best = .12; for (const k of ['toesL', 'toesR', 'footL', 'footR', 'shinL', 'shinR', 'handL', 'handR', 'pelvis']) { const d = a.P[k].distanceTo(b.P[k]) + Math.max(0, Math.min(a.P[k].y, b.P[k].y) - .16); if (d < best) { best = d; halt = k; } }
    if (halt) { const v = a.P[halt].clone().lerp(b.P[halt], t).sub(P[halt]); for (const k of this.bones) P[k].add(v); }
    this.aufBoden();
    this.bones.forEach((k, i) => { this.list[i].position.copy(P[k]); this.list[i].quaternion.copy(Q[k]); });
  }
  // Nichts geht durch den Boden: Hände und Füße werden so weit angehoben, dass sie aufliegen, Ellbogen und Knie geben dafür nach
  tief(s, art) { const m = (this.tk ||= {}), k = art + s; m[k] ||= new Set(this.bones.map((b, i) => (b.endsWith(s) && art.test(b) ? i : -1))); return this.skin(2, m[k]).min.y; }
  aufBoden() {
    const { P, Q } = this, dreh = (a, b) => new T.Quaternion().setFromUnitVectors(a.normalize(), b);
    // Hebt das Ende stufenlos um y an. Jeder Knochen dreht sich nur so weit wie nötig, deshalb springt nichts.
    const heb = (y, A, B, C, ab, cd, enden, l1, l2, hilfe) => {
      const a = P[A].clone(), b = P[B].clone(), z0 = P[C].clone(), z = z0.clone(); z.y -= y;
      const pol = b.clone().sub(a.clone().lerp(z0, .5)).addScaledVector(hilfe, .015), [u, f] = this.ik(a, z, l1, l2, pol);
      const q1 = dreh(b.clone().sub(a), u), q2 = dreh(z0.sub(b), f); Q[A].premultiply(q1); if (ab) { this.child(ab, A); Q[ab].premultiply(q1); }
      P[B] = a.addScaledVector(u, l1); Q[B].premultiply(q2); if (cd) { this.child(cd, B); Q[cd].premultiply(q2); } P[C] = P[B].clone().addScaledVector(f, l2); enden.forEach((k) => this.child(k, C));
    };
    for (const s of ['L', 'R']) {
      const r = this['r' + s], y = this.tief(s, /hand|fing|thumb/), sg = s === 'L' ? 1 : -1;
      if (y < 0) heb(y, 'armA' + s, 'foreA' + s, 'hand' + s, 'armB' + s, 'foreB' + s, ['fing' + s, 'thumb' + s], r.ul, r.fl, V([sg * .4, -.3, -1]).applyQuaternion(Q.chest));
      const yf = this.tief(s, /foot|toes/) + .008; if (yf < 0) heb(yf, 'thighA' + s, 'shin' + s, 'foot' + s, 'thighB' + s, null, ['toes' + s], r.tl, r.sl, Z.clone().applyQuaternion(Q['shin' + s]));
    }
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
    if (this.knoten && !bonesOnly && P.head) { for (const { c, r } of this.knoten) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1]]) { v.set(...d).multiplyScalar(r).add(c).sub(J.head).applyQuaternion(Q.head).add(P.head); box.expandByPoint(v); if (pts) pts.push(v.clone()); } }
    return box;
  }
  pose(p) {
    this.mesh.morphTargetInfluences[0] = p.dome || 0;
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
    this.arm('L', p.l); this.arm('R', p.r); this.aufBoden();
    this.bones.forEach((b, i) => { this.list[i].position.copy(P[b]); this.list[i].quaternion.copy(Q[b]); });
  }
}

// ---------- Bühne ----------
const mat = (c, r = .6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function rod(a, b, r, m) {
  const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 20), m);
  o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); o.castShadow = true; return o;
}
const WOOD = '#c98f5e', STEEL = '#b9a9a6';
function buildProp([k, o = {}]) {
  const g = new T.Group();
  if (k === 'barre') { // längs x (oder z mit along:'z')
    const h = o.h || 1.02, w = o.w || .85, c = V([o.x || 0, 0, o.z || 0]), d = o.along === 'z' ? Z : new T.Vector3(1, 0, 0);
    const A = c.clone().addScaledVector(d, -w), B = c.clone().addScaledVector(d, w);
    g.add(rod(A.clone().setY(h), B.clone().setY(h), .022, mat(WOOD)));
    for (const e of [A, B]) { const i = e.clone().lerp(c, .12); g.add(rod(i.clone().setY(0), i.clone().setY(h), .014, mat(STEEL, .35, .5))); const s = o.along === 'z' ? new T.Vector3(1, 0, 0) : Z; g.add(rod(i.clone().addScaledVector(s, -.2).setY(.014), i.clone().addScaledVector(s, .2).setY(.014), .014, mat(STEEL, .35, .5))); }
  } else if (k === 'box') {
    const m = new T.Mesh(new T.BoxGeometry(...o.s), mat(o.c || look.geraet, .8)); m.position.set(...o.at); m.castShadow = m.receiveShadow = true; g.add(m);
  } else if (k === 'wall') {
    const m = new T.Mesh(new T.BoxGeometry(...(o.s || [1.7, 1.9, .04])), mat(look.wand, .95)); m.material.emissive.set(look.wand).multiplyScalar(.1); m.position.set(...o.at); m.receiveShadow = true; g.add(m);
  } else if (k === 'chair') {
    const m = mat(WOOD), [x, z] = o.at, h = .45, w = .21; const s = new T.Mesh(new T.BoxGeometry(.44, .035, .42), m); s.position.set(x, h - .018, z); s.castShadow = s.receiveShadow = true; g.add(s);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(rod(V([x + a * w * .92, 0, z + b * w * .9]), V([x + a * w * .92, h, z + b * w * .9]), .016, m));
  } else if (k === 'mat') {
    const m = new T.Mesh(new T.BoxGeometry(...(o.s || [.7, .012, 1.9])), mat(look.matte, .95)); m.position.set(o.x || 0, -.006, o.z || 0); m.receiveShadow = true; g.add(m);
  } else if (k === 'towel') { const m = new T.Mesh(new T.BoxGeometry(...o.s), mat('#fff3ee', 1)); m.position.set(...o.at); m.receiveShadow = true; g.add(m);
  } else if (k === 'ball') { const m = new T.Mesh(new T.SphereGeometry(o.r, 32, 24), mat(look.geraet, .7)); m.position.set(...o.at); m.castShadow = true; g.add(m); }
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
    Object.assign(k.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: .5, far: 8 }); k.shadow.bias = -.0006; k.shadow.normalBias = .012; k.shadow.radius = 5;
    const rim = this.rim = new T.DirectionalLight('#ffc9d2', 1.1);
    this.scene.add(k, k.target, rim, rim.target);
    const fl = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ color: '#2a1650', opacity: .3 })); this.fl = fl; fl.rotation.x = -Math.PI / 2; fl.position.y = -.001; fl.receiveShadow = true; this.scene.add(fl);
    this.props = new T.Group(); this.scene.add(this.props); this.band = null;
    this.yaw = 0; this.pitch = 0; this.canvas = canvas;
  }
  person(body) { // andere Tänzerin, gleiche Bühne
    this.scene.remove(this.d.group); this.d.g.dispose(); this.d.mesh.material.dispose(); this.d = new Dancer(body); this.scene.add(this.d.group); const y = this.yaw; if (this.ex) { this.set(this.ex); this.yaw = y; this.view(); }
  }
  tint(k) { // Figur und Geräte in den Farben der Farbwelt
    look = LOOK[k] || LOOK.odile; const s = this.d.stoff;
    s.uTrikot.value.set(look.trikot); s.uSchuh.value.set(look.schuh); const z = this.d.beinStd ||= s.uBein.value.clone(); if (look.bein) s.uBein.value.set(look.bein); else s.uBein.value.copy(z); this.d.gummi.color.set(look.trikot); this.fl.material.color.set(look.schatten); this.bm?.color.set(look.band);
  }
  set(ex) { // ex: {pose, from, props, cam:[az,el], band}
    this.tint(document.documentElement.dataset.farbe);
    this.b = normalize(ex.pose); this.a = ex.from ? normalize({ ...ex.pose, ...ex.from }) : this.b;
    this.ex = ex; this.props.clear(); (ex.props || []).forEach((p) => this.props.add(buildProp(p)));
    const box = new T.Box3(), only = ex.focus === 'feet' ? new Set(this.d.bones.map((b, i) => (/foot|toes|shin/.test(b) ? i : -1))) : null; this.pts = []; for (const p of [this.a, this.b]) { this.d.pose(p); box.union(this.d.skin(only ? 5 : 23, only, this.pts)); }
    this.weich = null; if (this.a !== this.b && (WEICH.has(ex.id) || !passt(this.a, this.b))) { this.d.pose(this.a); const a = this.d.merk(); this.d.pose(this.b); this.weich = [a, this.d.merk()]; }
    if (this.rand && !ex.focus) for (const t of this.a === this.b ? [] : [.2, .4, .6, .8]) { this.stell(t); this.d.skin(23, null, this.pts); } this.basis = null; // auch unterwegs bleibt alles im Bild
    this.box = box; this.yaw = this.pitch = 0; this.view(); return this;
  }
  view(w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height) {
    if (this.w !== w || this.h !== h) { this.r.setSize(w, h, false); this.w = w; this.h = h; }
    if (!this.box) return;
    const [az, el] = this.ex.cam || [35, 8], a = (az + this.yaw) * Math.PI / 180, e = clamp(el + this.pitch, 2, 75) * Math.PI / 180;
    const c = this.box.getCenter(new T.Vector3()), dir = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    this.cam.aspect = w / h; this.cam.position.copy(c).add(dir); this.cam.lookAt(c); this.cam.updateProjectionMatrix();
    const x = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 0), y = new T.Vector3().setFromMatrixColumn(this.cam.matrix, 1);
    if (this.rand && this.ex.focus !== 'kopf') this.cam.position.copy(this.rahmen(w, h, a, e)); else {
      const ty = Math.tan(this.cam.fov * Math.PI / 360), tx = ty * w / h, eye = c.clone();
      let D = 4; // Bildausschnitt eng um den Körper legen
      for (let k = 0; k < 5; k++) {
        let L = 9, R = -9, B = 9, U = -9;
        for (const q of this.pts) { const p = q.clone().sub(eye), z = D - p.dot(dir), a = p.dot(x) / z, b = p.dot(y) / z; L = Math.min(L, a); R = Math.max(R, a); B = Math.min(B, b); U = Math.max(U, b); }
        eye.addScaledVector(x, (L + R) / 2 * D).addScaledVector(y, (U + B) / 2 * D);
        D = clamp(D * Math.max((R - L) / 2 / tx, (U - B) / 2 / ty), 1, 14);
      }
      this.cam.position.copy(eye).addScaledVector(dir, D * (this.ex.zoom || 1.1));
    }
    (this.ex.props || []).forEach(([k], i) => { if (k !== 'wall') return; const o = this.props.children[i].children[0], g = o.geometry.parameters, x = ['width', 'height', 'depth'].reduce((s, n, j, l) => (g[n] < g[l[s]] ? j : s), 0), an = (v) => v.getComponent(x) - o.position.getComponent(x); o.visible = an(this.cam.position) * an(c) > 0; }); // von hinten gesehen verdeckt die Wand nichts
    if (this.ex.focus === 'kopf') { const P = this.d.P.head; this.cam.position.set(P.x + dir.x * 1.2, P.y + .03 + dir.y * 1.2, P.z + dir.z * 1.2); this.cam.lookAt(P.x, P.y + .045, P.z); }
    const l = (o, dx, dy, dz) => { o.position.copy(c).addScaledVector(x, dx).addScaledVector(dir, dz); o.position.y = c.y + dy; o.target.position.copy(c); };
    l(this.key, -2, 3.4, 2); l(this.rim, 2.4, 1.6, -2.2);
  }
  // Feste Ränder in Bildpunkten statt Zoom je Übung. rand() liefert {o, u, s, k: [Breite, Unterkante der Knöpfe oben]}
  passe(w, h, a, e, o, u, s, Dmin, nah = this.ex.focus) {
    const dir = new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), x = new T.Vector3(Math.cos(a), 0, -Math.sin(a)), y = new T.Vector3().crossVectors(dir, x), n = this.pts.length;
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), c = this.box.getCenter(new T.Vector3()); this.pts.forEach((q, i) => { const p = q.clone().sub(c); X[i] = p.dot(x); Y[i] = p.dot(y); Z[i] = p.dot(dir); });
    const f = 2 * Math.tan(this.cam.fov * Math.PI / 360) / h, tw = (w - 2 * s) * f, th = (h - o - u) * f, unten = (u - h / 2) * f; let D = 4, ex = 0, ey = 0;
    if (!nah) Dmin = Math.max(Dmin, 1.5 / th); // Sitzende und Kniende werden nicht riesig, alle haben ungefähr denselben Maßstab
    for (let k = 0; k < 9; k++) {
      let L = 9, R = -9, B = 9, U = -9; for (let i = 0; i < n; i++) { const z = D - Z[i], p = (X[i] - ex) / z, q = (Y[i] - ey) / z; if (p < L) L = p; if (p > R) R = p; if (q < B) B = q; if (q > U) U = q; }
      ex += (L + R) / 2 * D; ey += (B - unten - Math.max(0, th - U + B) * .4) * D; if (k < 7) D = clamp(D * Math.max((R - L) / tw, (U - B) / th), Dmin || .4, 14);
    }
    return { D, eye: c.addScaledVector(x, ex).addScaledVector(y, ey).addScaledVector(dir, D), stoss: (bk, uk) => { for (let i = 0; i < n; i++) { const z = D - Z[i], p = w / 2 + (X[i] - ex) / z / f, q = h / 2 - (Y[i] - ey) / z / f; if (q < uk && (p < bk || p > w - bk)) return true; } return false; } };
  }
  rahmen(w, h, a, e) {
    const key = `${w} ${h}`;
    if (this.basis?.key !== key) { // Größe steht für die Ansicht von vorn fest, beim Drehen wird nur kleiner, was sonst anstößt
      const r = this.rand(); if (this.ex.focus) Object.assign(r, { o: 0, u: 46, s: 46, k: null }); const [az, el] = this.ex.cam || [35, 8], g = [az * Math.PI / 180, clamp(el, 2, 75) * Math.PI / 180]; let o = r.o, p = this.passe(w, h, ...g, o, r.u, r.s, 0);
      if (r.k && p.stoss(...r.k)) { o = r.k[1]; p = this.passe(w, h, ...g, o, r.u, r.s, 0); } this.basis = { key, D: p.D, o, u: r.u, s: r.s };
    }
    const b = this.basis; return this.passe(w, h, a, e, b.o, b.u, b.s, b.D).eye;
  }
  stell(t) { // Haltung zwischen Anfang (0) und Ende (1), immer ohne Sprung
    if (t >= 1 || t <= 0 || !this.weich) return this.d.pose(t >= 1 ? this.b : t <= 0 ? this.a : mix(this.a, this.b, t));
    this.d.zwischen(this.weich[0], this.weich[1], t);
  }
  draw(t = 1) {
    this.stell(t);
    if (this.band) { this.scene.remove(this.band); this.band.geometry.dispose(); this.band = null; }
    if (this.ex.band) {
      const pts = this.ex.band.map((n) => (Array.isArray(n) ? this.d.anchor(n[0]).add(V(n[1])) : this.d.anchor(n)));
      const cv = new T.CatmullRomCurve3(pts, false, 'catmullrom', .15);
      this.band = new T.Mesh(new T.TubeGeometry(cv, 40, .011, 8), this.bm || (this.bm = mat(look.band, .6))); this.band.castShadow = true; this.scene.add(this.band);
    }
    this.r.render(this.scene, this.cam);
  }
}
