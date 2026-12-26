// Die Tänzerinnen: Körper stammen aus MakeHuman (CC0), Haut, Gesicht, Haare und Kleidung entstehen hier im Shader.
import * as T from './vendor/three.module.min.js';
export const GLSL_V = '\nattribute vec4 glied; varying vec4 vGl; varying vec3 vR;';
export const GLSL_F = `
varying vec4 vGl; varying vec3 vR; uniform vec3 uBraue, uTrikot, uSchuh, uHaar, uHaut, uLippe, uIris, uBein; uniform vec4 uKopf, uRumpf; uniform vec4 uMund; uniform float uRouge;
float kante(float d) { float w = fwidth(d) * .75 + 1e-5; return smoothstep(-w, w, d); }
float zuf(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float rausch(float x) { float i = floor(x), f = fract(x); return mix(zuf(i), zuf(i + 1.), f * f * (3. - 2. * f)); }
float straehne(float x) { return mix(rausch(x), .5, clamp(fwidth(x) * .9, 0., 1.)); }
float haarmaske(vec3 r) { float ax = abs(r.x), h = (r.y - (uKopf.x - .075 + .8 * (r.z - uKopf.w - .03) + .35 * max(0., .05 - ax) * step(.05, r.z))) * .75;
  if (ax > .06) h = min(h, length(vec2(r.y - uKopf.x + .012, (r.z - (uKopf.z + uKopf.w) * .5 + .012) * 1.3)) - .026);
  return r.y > uKopf.x - .13 ? h : -1.; }
float stoff(vec3 r) { float ax = abs(r.x);
  float k = clamp((r.z + .005) / .05, 0., 1.);
  return min(min((r.y - (uRumpf.x - .004 + max(0., ax - .025) * .95)) * .72, (1.17 + .095 * k + pow(ax / .085, 2.) * .12 - r.y) * .6), min(length(vec2(ax - uRumpf.y - .02, r.y - uRumpf.z + .012)) - .068, min(uRumpf.y - .026 - ax + max(0., uRumpf.z + .02 - r.y) * 3., uRumpf.y + .014 - ax + max(0., uRumpf.z - .1 - r.y) * .25))); }
vec3 farbeVon(vec3 r) {
  float ax = abs(r.x), teil = vGl.w * 255. / 60.;
  if (teil > 2.5) return uHaar * .45;
  if (teil > .5) { vec2 p = vec2(r.x - (teil < 1.5 ? uKopf.y : -uKopf.y), r.y - uKopf.x + .0004); float d = length(p), w = fwidth(d) + 1e-5;
    vec3 c = mix(vec3(.94, .91, .89), vec3(.62, .55, .54), smoothstep(.001, .0065, p.y));
    c = mix(uIris * (1. - .35 * smoothstep(-.001, .005, p.y)) * (1. + .5 * smoothstep(.0045, .003, d)), c, smoothstep(.0058 - w, .0058 + w, d)); c = mix(vec3(.02), c, smoothstep(.0025 - w, .0025 + w, d));
    float g = length(p - vec2(.0019, .0022)); return mix(vec3(1.), c, smoothstep(.0011 - w, .0011 + w, g)); }
  vec3 haut = uHaut;
  if (r.z > uKopf.z - .075 && r.y > uKopf.x - .11) {
    haut = mix(haut, uLippe, uRouge * exp(-pow(length(vec2((ax - uKopf.y - .013) * .85, r.y - uKopf.x + .031)) / .0155, 2.)));
    haut = mix(haut, uHaut * .72, .5 * exp(-pow(length(vec2((ax - uKopf.y) * .55, r.y - uKopf.x - .0085)) / .006, 2.)));
    float t = (ax - uKopf.y + .0175) / .043, yb = uKopf.x + .0178 + .0105 * t * (1.5 - t), dick = mix(.0044, .0017, smoothstep(.2, 1., t)) * smoothstep(-.08, .1, t);
    float br = smoothstep(dick, dick * .35, abs(r.y - yb)) * step(-.06, t) * smoothstep(1.03, .9, t) * (.72 + .28 * straehne((ax * .6 + r.y) * 2400.));
    haut = mix(haut, uBraue * .8 + uHaut * .06, br * .88);
    float u = ax / uMund.w, q = 1. - u * u; if (q > 0.) { float yc = uMund.x + .0022 * u * u, o = yc + (uMund.y - uMund.x) * pow(q, .8) * (1. - .2 * exp(-pow(ax / .0032, 2.))), un = yc - (uMund.x - uMund.z) * pow(q, .62), l = kante(o - r.y) * kante(r.y - un);
      haut = mix(haut, uLippe * (r.y > yc ? .88 : 1.04), l * .85); haut = mix(haut, uLippe * .38, exp(-pow((r.y - yc) / .0008, 2.)) * smoothstep(0., .25, q) * .8); } }
  vec3 c = mix(haut, uBein, smoothstep(.45, .35, vGl.x) * step(r.y, uRumpf.x + .22));
  float s = .05 - r.y + max(0., -r.z) * .25; if (vGl.z > .2) c = mix(c, uSchuh * (s < .0045 ? .82 : 1.), kante(s));
  float h = haarmaske(r); if (h > -.02) { float x = atan(r.x, r.y - uKopf.x - .052) * 60.;
    float st = straehne(x) * .4 + straehne(x * 2.7 + 9.) * .25 + straehne(x * .38 + 3.) * .35; c = mix(c, uHaar * (.55 + .95 * st), smoothstep(-.0035 - .003 * straehne(x * 2.), .003, h)); }
  float d = stoff(r); if (d > -.02 && r.y < uKopf.x - .1) c = mix(c, uTrikot * (d < .0042 ? .74 : 1.), kante(d));
  return c;
}`;
const lin = (c) => new T.Color(c);
export function uniforms(b) {
  const p = b.person, m = b.mass, J = b.J;
  return { uTrikot: { value: lin('#fff') }, uSchuh: { value: lin('#fff') }, uHaar: { value: lin(p.haar) }, uBraue: { value: lin(p.braue) }, uHaut: { value: lin(p.haut) }, uLippe: { value: lin(p.lippe) }, uIris: { value: lin(p.iris) }, uBein: { value: lin(p.bein) }, uRouge: { value: p.rouge },
    uKopf: { value: new T.Vector4(m.ey, m.ex, m.zf, m.zb) }, uRumpf: { value: new T.Vector4(m.cy, m.sx, m.sy, J.neck.y) }, uMund: { value: new T.Vector4(...m.mund) } };
}
// Haarknoten: gewickelter Dutt oder Lockenknoten
function kugel(r, locken, base) {
  const geo = new T.SphereGeometry(r, 56, 40), P = geo.attributes.position, v = new T.Vector3(), col = [], k = new T.Color();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const th = Math.acos(T.MathUtils.clamp(-v.z / r, -1, 1)), ph = Math.atan2(v.y, v.x); let q;
    if (locken) q = Math.sin(v.x * 260 + 2 * Math.sin(v.y * 190)) * Math.sin(v.y * 250 + 2 * Math.sin(v.z * 170)) * Math.sin(v.z * 240 + 1); else q = Math.sin(ph + th * 7.5);
    v.multiplyScalar(1 + (locken ? .09 : .07) * q); if (!locken) v.z *= .74; P.setXYZ(i, v.x, v.y, v.z);
    k.copy(base).multiplyScalar(locken ? .9 + .5 * q : (.82 + .34 * q) * (.86 + .28 * Math.sin(th * 7.5 * 9 + ph * 9))); col.push(k.r, k.g, k.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: locken ? .85 : .5 }));
}
/** Frisur samt Haargummi, sitzt fest am Kopfknochen */
export function knoten(b, trikot) {
  const g = new T.Group(), { ey, zb } = b.mass, base = lin(b.person.haar), art = b.frisur; b.knoten = [];
  const setze = (c, r, locken, dir) => {
    const m = kugel(r, locken, base); m.position.copy(c); m.castShadow = true; if (!locken) m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), dir.clone().negate());
    const ring = new T.Mesh(new T.TorusGeometry(r * (locken ? .57 : .68), .0055, 12, 40), trikot); ring.position.copy(c).addScaledVector(dir, r * (locken ? .75 : .49)); ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
    g.add(m, ring); b.knoten.push({ c, r: r * 1.1 });
  };
  if (art === 'zwei') for (const s of [1, -1]) setze(new T.Vector3(s * .062, ey + .094, zb + .058), .034, false, new T.Vector3(-s * .5, -.8, .33).normalize());
  else if (art === 'locken') setze(new T.Vector3(0, ey + .118, zb + .012), .06, true, new T.Vector3(0, -.93, .37).normalize());
  else setze(new T.Vector3(0, ey + (art === 'tief' ? -.012 : .056), zb + (art === 'tief' ? -.012 : -.02)), .041, false, new T.Vector3(0, -.12, 1).normalize());
  g.position.copy(b.J.head).negate(); const o = new T.Group(); o.add(g); return o;
}
