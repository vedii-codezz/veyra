import * as THREE from "three";
import type { SalaryCase } from "@/lib/finance";
import { formatCurrency } from "@/lib/utils/currency";
import { createSound } from "./sound";
import { createCues, createGovernor } from "./timing";

export type Suspect = "rent" | "food" | "week";
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

// Where each receipt hangs on the board: x, y, tilt.
const SLIPS: Record<string, [number, number, number]> = {
  r1: [-1.13, 1.30, -.06], r2: [-.80, 1.24, .07],
  f1: [-.42, 1.75, .06], f2: [.44, 1.80, -.07], f3: [-.40, 1.25, .04],
  w1: [.62, 1.26, .05], w2: [.88, 1.20, -.05], w3: [1.13, 1.30, .08],
};
// The photo each accusation walks up to, and the receipt it then reads.
const CASE: Record<Suspect, { at: [number, number]; slip: string }> = {
  rent: { at: [-.92, 1.80], slip: "r1" },
  food: { at: [0, 1.86], slip: "f2" },
  week: { at: [.92, 1.79], slip: "w1" },
};

const accusedKey = "veyra-case-accused";
let visited = false; // true once the story has run in this document, so a later mount can only be Back or Forward

// Builds the room inside `container`, which holds the captions as HTML. Returns a function that tears it all down.
export function createRoom(container: HTMLElement, figures: SalaryCase, fonts: { mono: string; hand: string }) {
// Units are metres. Wall is the plane z=0, floor is y=0, the visitor stands at +z.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let dead = false;
const events = new AbortController(), signal = events.signal, textures: THREE.Texture[] = [];
const css = getComputedStyle(container);
const ink = (name: string, alpha = 1) => css.getPropertyValue(`--case-${name}`).trim() + (alpha < 1 ? Math.round(alpha * 255).toString(16).padStart(2, '0') : '');

const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
let renderer: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }); }
catch { container.dataset.state = 'flat'; return () => {}; }
container.prepend(canvas);
const small = Math.min(innerWidth, innerHeight) < 600;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .05, 30);

/* ---------- textures ---------- */
const loader = new THREE.TextureLoader(), waits: Promise<unknown>[] = [];
const tex = (f: string, srgb = true, rx = 1, ry = rx) => {
  let t!: THREE.Texture; waits.push(new Promise((ok, no) => { t = loader.load('/case/' + f, ok, undefined, () => no(new Error(f))); }));
  textures.push(t);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
const add = <G extends THREE.BufferGeometry, M extends THREE.Material>(geo: G, mat: M, x = 0, y = 0, z = 0, cast = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
};
const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

const paperN = tex('paper-n.jpg', false), wood = tex('wood.jpg');
const woodM = std({ map: wood, roughness: .55, color: 0xb9a48f });

/* ---------- the room ---------- */
const floor = add(new THREE.PlaneGeometry(9, 7), std({
  map: tex('floor.jpg', true, 4, 3.1), roughnessMap: tex('floor-r.jpg', false, 4, 3.1), roughness: 1,
  normalMap: tex('floor-n.jpg', false, 4, 3.1), normalScale: new THREE.Vector2(.5, .5) }), 0, 0, 3.5, false);
floor.rotation.x = -Math.PI / 2;
const chalkMap = tex('chalk.jpg', false);
const chalk = add(new THREE.PlaneGeometry(3.6, 2.4), std({ color: 0xe9e2d2, alphaMap: chalkMap, transparent: true, roughness: 1,
  polygonOffset: true, polygonOffsetFactor: -2 }), 0, .002, 2.35, false);
chalk.rotation.x = -Math.PI / 2;
const wallMat = std({ map: tex('wall.jpg', true, 3.2, 1.4), normalMap: tex('wall-n.jpg', false, 3.2, 1.4), normalScale: new THREE.Vector2(.9, .9), roughness: .93 });
add(new THREE.PlaneGeometry(9, 3.6), wallMat, 0, 1.8, 0, false);
for (const s of [-1, 1]) { const w = add(new THREE.PlaneGeometry(7, 3.6), wallMat, s * 3.7, 1.8, 3.5, false); w.rotation.y = -s * Math.PI / 2; }
// black border and skirting: the way red oxide floors were finished
const blackM = std({ color: 0x14110f, roughness: .4 });
box(9, .16, .025, blackM, 0, .08, .012); box(9, .003, .22, blackM, 0, .001, .13);

/* ---------- papers, drawn once on canvas ---------- */
const page = (w: number, h: number, draw: Draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; textures.push(t); return t;
};
const stain = (g: CanvasRenderingContext2D, w: number, h: number, base: string) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { const x = rnd() * w, y = rnd() * h, r = (.15 + rnd() * .4) * w, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, ink('stain', .05 + rnd() * .07)); q.addColorStop(1, ink('stain', 0)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
};
const mono = (s: number, b = 400) => `${b} ${s}px ${fonts.mono},monospace`, hand = (s: number) => `400 ${s}px ${fonts.hand},cursive`;
const rupee = (n: number) => formatCurrency(n);
const printed = (date: string) => new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).toUpperCase().replace('SEPT', 'SEP');

// a sheet that curls away from the wall, so the torch gives it a moving shadow
const sheet = (w: number, h: number, curl: number) => {
  const g = new THREE.PlaneGeometry(w, h, 10, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = .5 - p.getY(i) / h; p.setZ(i, .004 + curl * (y * y * (1 + .6 * x) + .18 * x * x * y)); }
  g.computeVertexNormals(); return g;
};
const pinM = std({ color: 0xa3140f, roughness: .3 }), pins: Record<string, THREE.Vector3> = {};
const pinGeo = new THREE.SphereGeometry(.013, 20, 14), shaft = new THREE.CylinderGeometry(.0045, .0075, .02, 10).rotateX(Math.PI / 2);
const Z = .062;
const pin = (x: number, y: number) => { add(shaft, pinM, x, y, Z + .012); add(pinGeo, pinM, x, y, Z + .026); return V(x, y, Z + .017); };
const pinUp = (name: string, w: number, h: number, x: number, y: number, rot: number, map: THREE.Texture, curl = .035) => {
  const m = add(sheet(w, h, curl), std({ map, normalMap: paperN, normalScale: new THREE.Vector2(.45, .45), side: THREE.DoubleSide, roughness: .8 }), x, y, Z - .002);
  m.rotation.z = rot; const d = h / 2 - .022; pins[name] = pin(x - Math.sin(rot) * d, y + Math.cos(rot) * d); return m;
};

let back: THREE.Mesh, you: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, late: THREE.Mesh[], glow: THREE.MeshStandardMaterial, chalked: THREE.Mesh;
const buildPapers = async () => {
  await Promise.all([document.fonts.load(mono(40), '₹A'), document.fonts.load(mono(40, 700), '₹A'), document.fonts.load(hand(60))]).catch(() => {});
  const photoImg = await Promise.all(['rent', 'food', 'week', 'you'].map(n => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `/case/${n}.jpg`; })));
  if (dead) return;
  // suspects
  const photo = (img: HTMLImageElement, label: string) => page(560, 740, (g, w, h) => {
    stain(g, w, h, ink('photo')); g.drawImage(img, 0, 0, 640, 720, 30, 30, w - 60, 562);
    g.fillStyle = ink('photo-ink'); g.font = hand(label.length > 8 ? 88 : 104); g.textAlign = 'center'; g.save(); g.translate(w / 2, h - 48); g.rotate(-.025); g.fillText(label, 0, 0); g.restore();
  });
  const S = .40, H = S * 740 / 560;
  pinUp('rent', S, H, -.92, 1.80, .045, photo(photoImg[0], 'RENT'), .028);
  pinUp('food', S, H, 0, 1.86, -.03, photo(photoImg[1], 'FOOD'), .034);
  pinUp('week', S, H, .92, 1.79, .035, photo(photoImg[2], 'THE WEEKEND'), .03);
  // the fourth photo, face to the wall
  const YW = S * .92, YH = H * .92;
  back = pinUp('back', S * .92, H * .92, .03, 1.19, -.07, page(560, 740, (g, w, h) => {
    stain(g, w, h, ink('back')); g.strokeStyle = ink('back-line', .35); g.lineWidth = 3; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = ink('question', .9); g.font = hand(330); g.textAlign = 'center'; g.fillText('?', w / 2, h / 2 + 105);
  }), .05);
  // its other side: whoever is holding the torch. The torch in the picture answers the one in your hand.
  const flare = page(560, 740, (g, w, h) => { g.fillStyle = 'black'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    for (const [rad, a] of [[300, .30], [120, .5], [44, 1]]) { const q = g.createRadialGradient(365, 354, 0, 365, 354, rad); q.addColorStop(0, ink('flare', a)); q.addColorStop(1, ink('flare-edge', 0)); g.fillStyle = q; g.fillRect(0, 0, w, h); }
    const q = g.createLinearGradient(80, 0, 560, 0); q.addColorStop(0, 'transparent'); q.addColorStop(.59, ink('streak', .55)); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(30, 351, 500, 5); });
  you = add(sheet(YW, YH, .05), std({ map: photo(photoImg[3], 'YOU'), normalMap: paperN, normalScale: new THREE.Vector2(.45, .45), emissive: 0xffffff, emissiveMap: flare, emissiveIntensity: 0 }), .03, 1.19, Z - .002);
  you.visible = false;
  // receipts, straight from August's transactions
  const receipt = (shop: string, date: string, rows: { label: string; amount: number }[]) => page(360, 270 + rows.length * 46 + 120, (g, w, h) => {
    stain(g, w, h, ink('receipt')); g.fillStyle = ink('receipt-ink'); g.textAlign = 'center'; g.font = mono(shop.length > 16 ? 27 : 33, 700); g.translate(0, 34); g.fillText(shop, w / 2, 62);
    g.font = mono(24); g.fillText(date, w / 2, 100); g.fillText('- - - - - - - - - - - -', w / 2, 136);
    rows.forEach(({ label, amount }, i) => { g.textAlign = 'left'; g.fillText(label, 26, 180 + i * 46); g.textAlign = 'right'; g.fillText(amount.toLocaleString('en-IN'), w - 26, 180 + i * 46); });
    const y = 180 + rows.length * 46; g.textAlign = 'center'; g.fillText('- - - - - - - - - - - -', w / 2, y);
    g.font = mono(22, 700); g.fillText('PAID FROM A/C 0095', w / 2, y + 88);
    g.font = mono(34, 700); g.textAlign = 'left'; g.fillText('TOTAL', 26, y + 48); g.textAlign = 'right'; g.fillText(rupee(rows.reduce((s, r) => s + r.amount, 0)), w - 26, y + 48);
  });
  const slip = (n: string, x: number, y: number, r: number, map: THREE.CanvasTexture, w = .185) => pinUp(n, w, w * map.image.height / 360, x, y, r, map, .05);
  for (const { id, shop, date, rows } of figures.receipts) {
    const day = id.startsWith('w') ? new Date(date).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }).toUpperCase() + ' ' : '';
    slip(id, ...SLIPS[id], receipt(shop, day + printed(date), rows));
  }
  // red string, sagging a little
  const strM = std({ color: 0xa81812, roughness: .9, emissive: 0x1c0202 });
  const string = (a: string, b: string, sag = .03) => { const A = pins[a], B = pins[b], m = A.clone().lerp(B, .5); m.y -= sag; m.z += .012;
    return add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, m, B), 24, .0028, 6), strM); };
  [['rent', 'r1'], ['rent', 'r2'], ['food', 'f1'], ['food', 'f2'], ['food', 'f3'], ['week', 'w1'], ['week', 'w2'], ['week', 'w3'], ['rent', 'food', .05], ['food', 'week', .05],
   ['r2', 'back'], ['w1', 'back'], ['f2', 'back'], ['f3', 'back']].forEach(([a, b, sag]) => string(a as string, b as string, sag as number | undefined));
  // the ones that only get tied at the end, all to the same photo
  late = ['r1', 'rent', 'f1', 'week', 'w2', 'w3'].map((n, i) => string(n, 'back', .015 + i * .006));
  glow = strM;

  // the victim: an empty pay envelope, inside the outline
  const env = page(900, 440, (g, w, h) => {
    stain(g, w, h, ink('envelope')); g.strokeStyle = ink('envelope-fold', .4); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .3, h * .5); g.moveTo(0, h); g.lineTo(w * .3, h * .5); g.stroke();
    g.fillStyle = ink('envelope-ink'); g.font = mono(42, 700); g.fillText('SALARY  AUG 2026', 330, 130); g.font = mono(112, 700); g.fillText(rupee(figures.salary), 322, 250);
    g.font = mono(32); g.fillText('Paid into a/c 0095', 330, 312); g.fillText('Contents: none', 330, 356);
  });
  const eg = new THREE.PlaneGeometry(.60, .293, 24, 12), ep = eg.attributes.position;
  for (let i = 0; i < ep.count; i++) { const x = ep.getX(i) / .3; ep.setZ(i, .012 + .035 * Math.max(0, x) ** 3 + .006 * Math.sin(x * 5 + ep.getY(i) * 20)); }
  eg.computeVertexNormals();
  const e = add(eg, std({ map: env, normalMap: paperN, side: THREE.DoubleSide, roughness: .75 }), -.03, .002, 2.96); e.rotation.set(-Math.PI / 2, 0, .10);
  // torn flap beside it
  const flap = new THREE.Shape(); flap.moveTo(-.15, 0); for (let i = 0; i <= 14; i++) flap.lineTo(-.15 + i * .0214, (i % 2 ? .012 : 0) + rnd() * .012); flap.lineTo(.03, -.11); flap.lineTo(-.03, -.11);
  const f = add(new THREE.ShapeGeometry(flap), std({ color: 0x9c7440, side: THREE.DoubleSide }), .43, .02, 2.80); f.rotation.set(-1.35, .12, -1.2);
  // the answer, written on the floor at the very end, one stroke at a time
{ const t = page(1024, 300, (g, w, h) => { g.fillStyle = 'black'; g.fillRect(0, 0, w, h); g.fillStyle = 'white'; g.font = hand(290); g.textAlign = 'center'; g.fillText('YOU DID.', w / 2, 245);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'black'; for (let i = 0; i < 9000; i++) { g.globalAlpha = rnd() * .55; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 4); } });
  t.colorSpace = THREE.NoColorSpace; chalked = add(new THREE.PlaneGeometry(1.64, .48, 80, 1), std({ color: 0xe9e2d2, alphaMap: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }), 0, .003, 3.56, false);
    chalked.rotation.x = -Math.PI / 2; }
  // numbered evidence markers, folded like tents
  [[1, .50, 3.10, -.35], [2, -1.22, 2.92, .4], [3, 1.42, 2.55, -.5]].forEach(([n, x, z, r]) => {
    const t = page(256, 256, (g, w, h) => { stain(g, w, h, ink('marker')); g.fillStyle = ink('marker-ink'); g.font = mono(190, 700); g.textAlign = 'center'; g.fillText(String(n), w / 2, 192); });
    const G = new THREE.Group(), M = std({ map: t, side: THREE.DoubleSide, roughness: .5 });
    for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.13, .145), M); p.position.set(0, .068, s * .028); p.rotation.set(-s * .39, s < 0 ? Math.PI : 0, 0, 'YXZ'); if (s < 0) p.rotation.x = -.39; p.castShadow = p.receiveShadow = true; G.add(p); }
    G.position.set(x, 0, z); G.rotation.y = r; scene.add(G);
  });
};
// what is left of it: a few coins
const coinM = std({ color: 0xb9b2a2, metalness: .85, roughness: .38 });
[[.60, 2.72], [.67, 2.79], [.80, 2.66], [-.62, 3.18], [.98, 2.98]].forEach(([x, z], i) => add(new THREE.CylinderGeometry(.0135, .0135, .002, 28), coinM, x, .003 + (i === 1 ? .001 : 0), z));

/* ---------- board, table, window ---------- */
const BW = 2.75, BH = 1.36, BY = 1.60;
box(BW, BH, .04, std({ map: tex('cork.jpg', true, 2.6, 1.3), normalMap: tex('cork-n.jpg', false, 2.6, 1.3), roughness: .95 }), 0, BY, .036);
for (const s of [-1, 1]) { box(BW + .1, .055, .06, woodM, 0, BY + s * (BH / 2 + .02), .045); box(.055, BH + .1, .06, woodM, s * (BW / 2 + .02), BY, .045); }
// a narrow table under the board
box(1.9, .035, .42, woodM, .15, .74, .27); box(1.8, .09, .02, woodM, .15, .68, .46);
for (const x of [-.74, 1.04]) for (const z of [.1, .44]) box(.045, .73, .045, woodM, x, .365, z);
const lathe = (pts: number[][], mat: THREE.Material, x: number, y: number, z: number) => add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40), mat, x, y, z);
const clay = std({ color: 0x9a4f2c, roughness: .95, side: THREE.DoubleSide });
const bhar = (x: number, z: number) => { lathe([[0, .002], [.021, .002], [.024, .01], [.030, .035], [.0345, .062], [.036, .066], [.033, .066], [.028, .035], [.022, .012]], clay, x, .757, z); };
bhar(-.58, .36); bhar(-.49, .30); { const b = lathe([[.021, 0], [.030, .035], [.036, .066], [.033, .066], [.028, .035]], clay, -.36, .787, .37); b.rotation.set(.2, .3, 1.5); }
const tea = add(new THREE.CircleGeometry(.030, 24), std({ color: 0x4a2611, roughness: .15 }), -.58, .806, .36, false); tea.rotation.x = -Math.PI / 2;
// stacked case files
const files = [0x7d5f3b, 0x5d4a35, 0x86683f, 0x4b3a2a]; files.forEach((c, i) => { const b = box(.33, .022 + i % 2 * .008, .24, std({ color: c, normalMap: paperN }), .72 + (i % 2) * .015, .772 + i * .027, .27); b.rotation.y = -.2 + i * .13; });
// magnifying glass
{ const r = add(new THREE.TorusGeometry(.05, .005, 12, 40), std({ color: 0x8d7a4d, metalness: .9, roughness: .35 }), .12, .764, .35); r.rotation.x = Math.PI / 2;
  const h = add(new THREE.CylinderGeometry(.007, .010, .11, 14), std({ color: 0x1b120c, roughness: .3 }), .205, .766, .40); h.rotation.set(0, -.53, Math.PI / 2); }
// a chair pushed back
const chair = new THREE.Group(); [[.42, .03, .40, 0, .45, 0], [.04, .45, .04, -.18, .225, -.17], [.04, .45, .04, .18, .225, -.17], [.04, .95, .04, -.18, .475, .18], [.04, .95, .04, .18, .475, .18], [.36, .06, .025, 0, .90, .18], [.36, .05, .025, 0, .74, .18], [.36, .05, .025, 0, .60, .18]]
  .forEach(([w, h, d, x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodM); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; chair.add(m); });
chair.position.set(-1.62, 0, .82); chair.rotation.y = 2.5; scene.add(chair);

// Louvred shutters on the left wall. The moon outside is only a trace: the torch has to do the revealing.
const shutM = std({ color: 0x1f3a2c, roughness: .7 }), WZ = 2.35;
for (let i = 0; i < 19; i++) { const s = box(.012, .085, 1.24, shutM, -3.62, 1.02 + i * .083, WZ); s.rotation.z = .75; }
for (const z of [-.66, 0, .66]) box(.05, 1.75, .08, shutM, -3.62, 1.78, WZ + z);
for (const y of [.94, 2.62]) box(.05, .08, 1.4, shutM, -3.62, y, WZ);

const moon = new THREE.SpotLight(0x7fa0cf, 5, 14, .36, .25, 1.6);
moon.position.set(-6.7, 5.1, WZ + .5); moon.target.position.set(-1.7, 0, WZ - .15); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -.0006; moon.shadow.camera.near = 2.6; moon.shadow.radius = 3;
scene.add(moon, moon.target);
scene.children.forEach(m => { if (m instanceof THREE.Mesh && Math.abs(m.position.x + 3.7) < .001) m.castShadow = false; });
scene.add(new THREE.HemisphereLight(0x42567a, 0x1a0c08, .03));

/* ---------- torch ---------- */
const cookie = page(512, 512, (g, w) => {                    // real torches throw a hot core, a ring and a soft spill
  const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  [[0, 255], [.20, 235], [.34, 176], [.43, 148], [.50, 146], [.57, 98], [.75, 52], [.92, 22], [1, 0]].forEach(([s, v]) => q.addColorStop(s, `rgb(${v},${v * .97 | 0},${v * .92 | 0})`));
  g.fillStyle = q; g.fillRect(0, 0, w, w);
  g.globalAlpha = .06; g.strokeStyle = 'black'; for (let i = 0; i < 5; i++) { g.lineWidth = 3 + rnd() * 9; g.beginPath(); g.ellipse(w / 2 + rnd() * 20 - 10, w / 2 + rnd() * 20 - 10, 40 + i * 30, 38 + i * 31, rnd() * 3, 0, 7); g.stroke(); }
});
const torch = new THREE.SpotLight(0xffd3a0, 0, 40, .40, .35, 1.35);
torch.map = cookie; torch.castShadow = true; torch.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); torch.shadow.bias = -.0004; torch.shadow.normalBias = .006; torch.shadow.camera.near = .25; torch.shadow.radius = 2.5;
scene.add(torch, torch.target);
const bounce = new THREE.PointLight(0xffb27a, 0, 4.5, 1.6); scene.add(bounce);   // light coming back off whatever the torch hits

// dust, visible only where the beam passes
const N = small ? 700 : 1500, dp = new Float32Array(N * 3), ds = new Float32Array(N);
for (let i = 0; i < N; i++) { dp[i * 3] = -3 + rnd() * 6; dp[i * 3 + 1] = rnd() * 2.8; dp[i * 3 + 2] = .2 + rnd() * 5; ds[i] = rnd(); }
const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dustG.setAttribute('s', new THREE.BufferAttribute(ds, 1));
const dustM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { t: { value: 0 }, L: { value: V(0, 0, 0) }, D: { value: V(0, 0, -1) }, on: { value: 0 }, px: { value: 1 } },
  vertexShader: `attribute float s;uniform float t,on,px;uniform vec3 L,D;varying float a;
    void main(){vec3 p=position;p+=.16*vec3(sin(t*.11+s*40.),sin(t*.07+s*90.),cos(t*.09+s*60.));
    vec3 d=p-L;float r=length(d),c=dot(d/r,D);a=on*smoothstep(.90,.985,c)*(.35+.65*s)/(.5+r*r*.45);
    vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(px*(2.+5.*s*s)/-m.z,px*7.);a*=smoothstep(.25,.9,-m.z);}`,
  fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.58)*a*.55*smoothstep(.5,.0,d),1.);}` });
const dust = new THREE.Points(dustG, dustM); dust.frustumCulled = false; scene.add(dust);

/* ---------- grade: soft halation, film curve, grain ---------- */
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const post = new THREE.ShaderMaterial({ depthTest: false, uniforms: { m: { value: rt.texture }, t: { value: 0 }, r: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D m;uniform float t;uniform vec2 r;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=u-.5;vec2 k=c*dot(c,c)*.006;
      vec3 a=vec3(texture2D(m,u+k).r,texture2D(m,u).g,texture2D(m,u-k).b);vec3 b=vec3(0.);
      for(int i=0;i<8;i++){float g=float(i)*.785;b+=textureLod(m,u+vec2(cos(g),sin(g)*r.x/r.y)*.016,4.5).rgb;}
      a+=b/8.*vec3(.13,.09,.06);a=film(a*.86);
      float l=dot(a,vec3(.3,.6,.1));a=mix(a,a*vec3(.90,1.0,1.10)+vec3(.0,.002,.005),1.-smoothstep(0.,.25,l));
      a*=1.-.55*smoothstep(.25,.85,length(c*vec2(1.,.9)));
      a=mix(12.92*a,1.055*pow(max(a,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,a));
      a+=(h(gl_FragCoord.xy+fract(t)*917.)-.5)*.045*(1.-l*.6);gl_FragColor=vec4(a,1.);}` });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);

/* ---------- the walk ---------- */
// camera position, where it looks, where the torch points, and the width in metres that must stay in frame
const K = [
  { p: V(0, 2.75, 5.75), l: V(0, 0, 2.28), a: V(0, 0, 1.95), w: 3.35 },
  { p: V(.50, .62, 3.95), l: V(-.02, .02, 2.86), a: V(-.02, 0, 2.95), w: .95 },
  { p: V(0, 1.55, 3.6), l: V(0, 1.45, 0), a: V(0, 1.62, 0), w: 2.75 },
  { p: V(-.55, 1.62, 1.62), l: V(-.92, 1.58, 0), a: V(-.93, 1.77, 0), w: .74 },
  { p: V(.12, 1.70, 1.62), l: V(0, 1.65, 0), a: V(0, 1.84, 0), w: .74 },
  { p: V(.62, 1.60, 1.62), l: V(.92, 1.57, 0), a: V(.92, 1.76, 0), w: .74 },
  { p: V(-.12, 1.02, 1.30), l: V(.03, 1.06, 0), a: V(.03, 1.18, 0), w: .74 },
  { p: V(0, 1.62, 3.05), l: V(0, 1.42, 0), a: V(0, 1.62, 0), w: 2.45 },      // 7: the accusation
  { p: V(0, 0, 0), l: V(0, 0, 0), a: V(0, 0, 0), w: .5 },                    // 8, 9: filled in by accuse()
  { p: V(0, 0, 0), l: V(0, 0, 0), a: V(0, 0, 0), w: .3 },
  { p: V(.25, 1.30, 2.75), l: V(.02, 1.38, 0), a: V(.03, 1.30, 0), w: 2.45 },
  { p: V(.03, 1.18, 1.22), l: V(.03, 1.11, 0), a: V(.02, 1.18, 0), w: .55 },
  { p: V(0, 3.05, 6.55), l: V(0, 0, 3.02), a: V(0, 0, 3.25), w: 3.35 },
];
const sound = createSound(container.querySelector<HTMLButtonElement>('[data-sound]')!, signal);
// The accused's photo, then their receipt.
const aim = (who: Suspect) => {
  const [x, y] = CASE[who].at, [u, v] = SLIPS[CASE[who].slip];
  K[8].p.set(x * .8, y - .12, 1.22); K[8].l.set(x, y - .10, 0); K[8].a.set(x, y - .02, 0);
  K[9].p.set(u + .08, v - .02, .72); K[9].l.set(u, v - .05, 0); K[9].a.set(u, v - .01, 0);
};
// Both need a real pose before anyone is accused: left at zero, a scroll resting exactly on beat 7 puts NaN in the camera.
aim('rent');
// Remembered for this tab, so Back from the dashboard finds it.
const mark = (who: Suspect) => {
  aim(who); container.dataset.who = who; container.dataset.open = '';
  container.querySelectorAll<HTMLButtonElement>('button[value]').forEach(b => b.setAttribute('aria-pressed', String(b.value === who)));
  try { sessionStorage.setItem(accusedKey, who); } catch { /* Back then returns to the question */ }
};
const accuse = (who: Suspect) => {
  mark(who); read(); sound.play('thud');
  grip = 0; scrollTo({ top: secs[0].offsetHeight * 8, behavior: still ? 'instant' : 'smooth' });
};
const ease = (x: number) => x * x * x * (x * (6 * x - 15) + 10), tanV = Math.tan(camera.fov * Math.PI / 360);
const cp = V(0, 0, 0), cl = V(0, 0, 0), ca = V(0, 0, 0), tmp = V(0, 0, 0), dir = V(0, 0, 0), up = V(0, 1, 0), right = V(0, 0, 0);
const at = (k: number, asp: number) => { const s = K[k], d = s.p.distanceTo(s.l), need = s.w / 2 / (tanV * asp); return tmp.copy(s.p).sub(s.l).multiplyScalar(Math.max(1, need / d)).add(s.l); };
const pose = (x: number) => {
  x = Math.min(K.length - 1, Math.max(0, x)); const i = Math.min(K.length - 2, x | 0), f = ease(Math.min(1, Math.max(0, (x - i - .22) / .56)));
  cp.copy(at(i, camera.aspect)); cp.lerp(at(i + 1, camera.aspect), f); cl.lerpVectors(K[i].l, K[i + 1].l, f); ca.lerpVectors(K[i].a, K[i + 1].a, f); return x;
};
const ps = Array.from(container.querySelectorAll<HTMLElement>('[data-cap]')), secs = Array.from(container.querySelectorAll('section'));
let lastX = 0, lastY = 0, where = 0, cur = 0, seen = 0, grip = 0; const mouse = new THREE.Vector2(), ray = new THREE.Raycaster(), hit = V(0, 0, 2), goal = V(0, 0, 2);
const read = () => { const y = scrollY, h = secs[0].offsetHeight; where = y / h; };
// Only Back and Forward restore it. A fresh visit or a reload starts again.
// (A document that began on another page can only have reached the story that way: nothing links to it.)
const entered = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
const returning = visited || entered?.type === 'back_forward' || (!!entered && new URL(entered.name).pathname !== location.pathname);
visited = true;
let restored: Suspect | null = null;
try {
  if (returning) restored = sessionStorage.getItem(accusedKey) as Suspect | null; else sessionStorage.removeItem(accusedKey);
} catch { /* nothing was remembered */ }
const returnToEnd = () => { if (restored && restored in CASE) { mark(restored); scrollTo({ top: secs[0].offsetHeight * (secs.length - 1), behavior: 'instant' }); } };
returnToEnd();
// the pointer leaving the page (for the chat, say) must not leave the beam stuck off screen
let away = true; for (const [t, ev] of [[document.documentElement, 'pointerleave'], [window, 'blur']] as const) t.addEventListener(ev, () => { away = true; seen = 0; }, { signal });
addEventListener('scroll', () => { read(); grip *= .93; }, { passive: true, signal });
addEventListener('pointermove', e => {
  if (e.clientX === lastX && e.clientY === lastY) return;   // browsers also send moves when only the page moved
  lastX = e.clientX; lastY = e.clientY; mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); grip = 1; seen = 1; away = false; }, { passive: true, signal });
const aimed = V(0, 0, 0);
const throwRay = () => {                                    // nearest of floor, back wall and side walls
  ray.setFromCamera(mouse, camera); const o = ray.ray.origin, d = ray.ray.direction; let t = 12;
  if (d.y < 0) t = Math.min(t, -o.y / d.y); if (d.z < 0) t = Math.min(t, -o.z / d.z); if (d.x) t = Math.min(t, (Math.sign(d.x) * 3.7 - o.x) / d.x);
  return aimed.copy(d).multiplyScalar(t).add(o);
};
container.querySelectorAll<HTMLButtonElement>('button[value]').forEach(b => b.addEventListener('click', () => accuse(b.value as Suspect), { signal }));
container.querySelector('[data-again]')!.addEventListener('click', () => { grip = 0; scrollTo({ top: secs[0].offsetHeight * 7, behavior: still ? 'instant' : 'smooth' }); }, { signal });
const suspectAt = (e: MouseEvent) => {                       // a photo can be accused by clicking on it
  if (Math.abs(cur - 7) > .3 || (e.target as Element).closest('button, a')) return;
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); const h = throwRay();
  return h.z < .01 && (Object.keys(CASE) as Suspect[]).find(k => Math.abs(h.x - CASE[k].at[0]) < .21 && Math.abs(h.y - CASE[k].at[1]) < .28);
};
addEventListener('click', e => { const k = suspectAt(e); if (k) accuse(k); }, { signal });
addEventListener('pointermove', e => { document.body.style.cursor = suspectAt(e) ? 'pointer' : ''; }, { passive: true, signal });
let W = 0, H = 0, dpr = Math.min(devicePixelRatio, small ? 1.75 : 1.75);
const size = () => { W = innerWidth; H = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); rt.setSize(W * dpr | 0, H * dpr | 0); post.uniforms.r.value.set(W, H); dustM.uniforms.px.value = H * dpr / 420; camera.aspect = W / H; camera.updateProjectionMatrix(); read(); };
addEventListener('resize', size, { signal });

let T = 0, last = -1, start = -1;
const governor = createGovernor();
const frame = (now: number, dt: number) => {
  T = still ? 0 : now; const k = (r: number) => dt === Infinity ? 1 : 1 - Math.exp(-r * dt);
  cur += (where - cur) * k(still ? 60 : 5); const x = pose(cur);
  const sway = still ? 0 : 1; camera.position.copy(cp); camera.position.x += Math.sin(T * .5) * .012 * sway; camera.position.y += Math.sin(T * .83) * .009 * sway; camera.lookAt(cl);
  // the torch follows the pointer; left alone it settles on whatever matters in the scene
  camera.updateMatrixWorld();
  goal.copy(ca); if (!seen) { goal.x += Math.sin(T * .45) * (x < .6 ? .10 : .05) * sway; goal.z += (x < .6 ? Math.sin(T * .9) * .10 : 0) * sway; }
  if (away) grip *= 1 - k(1.6);
  if (grip > .02) goal.lerp(throwRay(), grip); hit.lerp(goal, k(9));
  right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1);
  const reach = cp.distanceTo(cl); torch.position.copy(camera.position).addScaledVector(right, .16 + reach * .11).addScaledVector(up, .05 + reach * .10);
  torch.target.position.copy(hit); torch.target.updateMatrixWorld();
  const on = dt === Infinity ? 1 : now < .5 ? 0 : now < .58 ? .7 : now < .74 ? .05 : now < .8 ? .9 : now < .92 ? .3 : 1;
  // wide: the floor shots. line: the whole line-up is lit for the question
  const d = torch.position.distanceTo(hit), wide = Math.max(0, 1 - x, x - 11), line = Math.max(0, 1 - Math.abs(x - 7) * 2); dir.copy(hit).sub(torch.position).normalize();
  torch.angle = Math.min(.62, Math.atan(Math.max(.42, Math.min(1.45 + .45 * wide + line * .5, d * (.32 + .06 * wide + .28 * line))) / d)); torch.intensity = on * 6.4 * Math.pow(d, 1.25);
  bounce.position.copy(hit).addScaledVector(dir, -.45); bounce.intensity = on * .2;
  // the twist: strings tie themselves to the last photo, it turns over, and the floor gets its answer
  const part = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  late.forEach((m, i) => { const n = m.geometry.index!.count; m.geometry.setDrawRange(0, Math.round(n / 6 * part(9.62 + i * .05, 9.86 + i * .05)) * 6); });
  glow.emissiveIntensity = 1 + 9 * part(9.7, 10.1) * (1 - part(11.3, 11.6));
  const turn = part(10.52, .5 + 10.38) * Math.PI, front = turn < Math.PI / 2; back.visible = front; you.visible = !front;
  const leaf = front ? back : you; leaf.rotation.set(0, front ? turn : turn - Math.PI, -.07); leaf.position.z = Z - .002 + Math.sin(turn) * .19;
  you.material.emissiveIntensity = on * (.10 + 1.25 * Math.exp(-Math.pow(Math.hypot(hit.x - .08, hit.y - 1.20) / .20, 2)));
  chalked.geometry.setDrawRange(0, Math.round(80 * Math.max(0, Math.min(1, (x - 11.72) / .24))) * 6);
  dustM.uniforms.t.value = T; dustM.uniforms.L.value.copy(torch.position); dustM.uniforms.D.value.copy(dir); dustM.uniforms.on.value = on;
  ps.forEach((p, i) => { const o = Math.max(0, Math.min(1, (.42 - Math.abs(x - i)) / .16)); p.style.opacity = String(o); p.style.visibility = o > .05 || !p.querySelector('button') ? '' : 'hidden'; });
  post.uniforms.t.value = T; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(qs, qc);
};
let cues: ReturnType<typeof createCues>;
const tick = (ms: number) => {
  if (start < 0) start = ms;
  if (last < 0) last = ms;
  const elapsed = (ms - last) / 1000; last = ms;
  if (governor.slow(elapsed) && dpr > .8) { dpr = Math.max(.8, dpr * .8); size(); }   // drop resolution before dropping frames, and never climb back
  frame((ms - start) / 1000, Math.min(.1, elapsed));
  cues(cur, where).forEach(sound.play);
};
// Nothing is drawn while the tab is hidden.
const run = () => { last = -1; governor.reset(); renderer.setAnimationLoop(document.hidden ? null : tick); };
(async () => {
  try {
    await Promise.all([buildPapers(), ...waits]);
    if (dead) return;
    returnToEnd();   // again: the browser may have restored its own scroll position meanwhile
    size(); frame(0, Infinity); moon.shadow.autoUpdate = false; container.dataset.state = 'ready';
    cues = createCues(cur);
    document.addEventListener('visibilitychange', run, { signal });
    run();
  } catch (e) { if (!dead) { container.dataset.state = 'error'; console.error(e); } }
})();

return () => {
  dead = true; events.abort(); sound.dispose(); renderer.setAnimationLoop(null); document.body.style.cursor = '';
  scene.traverse(o => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  textures.forEach(t => t.dispose()); moon.dispose(); torch.dispose(); rt.dispose(); post.dispose(); quad.geometry.dispose();
  renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
};
}
