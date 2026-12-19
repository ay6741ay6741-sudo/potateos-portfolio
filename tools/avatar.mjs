// Roblox avatar-3d -> models/avatar.bin + models/avatar.json (+ textures) for the site.
//
// Any player, two steps (every Roblox 3D endpoint needs a signed-in browser, so the tool never touches cookies):
//   1. node tools/avatar.mjs <RobloxUsername>     -> prints that player's avatar-3d link
//   2. Open the link while signed in to roblox.com, copy "imageUrl", then:  node tools/avatar.mjs "<imageUrl>"
//      (a saved copy of that JSON page also works:  node tools/avatar.mjs saved.json)
// Self-check without network:  node tools/avatar.mjs --selftest
import { writeFile, readFile, mkdir } from 'node:fs/promises';

const OUT = new URL('../models/', import.meta.url);

// rbxcdn hash -> URL (classic t0..t7 shard rule, with the newer tr host as a fallback)
const hashUrls = (h) => {
  if (/^https?:/.test(h)) return [h];
  let st = 31;
  for (const c of h) st ^= c.charCodeAt(0);
  let s32 = 31;
  for (const c of h.slice(0, 32)) s32 ^= c.charCodeAt(0);
  return [...new Set([`https://t${st % 8}.rbxcdn.com/${h}`, `https://t${s32 % 8}.rbxcdn.com/${h}`, `https://tr.rbxcdn.com/${h}`])];
};
const get = async (h, as = 'text') => {
  for (const u of hashUrls(h)) {
    const r = await fetch(u).catch(() => null);
    if (r?.ok) return as === 'buf' ? Buffer.from(await r.arrayBuffer()) : r.text();
  }
  throw new Error(`could not download ${h}`);
};

// MTL: material name -> texture hash (map_Kd)
export const parseMtl = (txt) => {
  const m = {};
  let cur;
  for (const line of txt.split(/\r?\n/)) {
    const [k, ...v] = line.trim().split(/\s+/);
    if (k === 'newmtl') m[(cur = v.join(' '))] = { map: null, kd: [1, 1, 1] };
    else if (cur && k === 'map_Kd') m[cur].map = v.join(' ');
    else if (cur && k === 'Kd') m[cur].kd = v.map(Number);
  }
  return m;
};

// OBJ -> deduped vertex arrays, indices grouped by material
export const parseObj = (txt) => {
  const v = [], vt = [], vn = [], groups = new Map(), key = new Map(), pos = [], nor = [], uv = [];
  let g = groups.get('') || (groups.set('', []), groups.get(''));
  const vert = (s) => {
    let i = key.get(s);
    if (i !== undefined) return i;
    const [a, b, c] = s.split('/').map((x) => (x ? parseInt(x, 10) : 0));
    const p = v[a > 0 ? a - 1 : v.length + a], t = b ? vt[b > 0 ? b - 1 : vt.length + b] : [0, 0], n = c ? vn[c > 0 ? c - 1 : vn.length + c] : [0, 1, 0];
    pos.push(...p); uv.push(...t); nor.push(...n);
    key.set(s, (i = pos.length / 3 - 1));
    return i;
  };
  for (const line of txt.split(/\r?\n/)) {
    const [k, ...r] = line.trim().split(/\s+/);
    if (k === 'v') v.push(r.slice(0, 3).map(Number));
    else if (k === 'vt') vt.push(r.slice(0, 2).map(Number));
    else if (k === 'vn') vn.push(r.slice(0, 3).map(Number));
    else if (k === 'usemtl') { const n = r.join(' '); g = groups.get(n) || (groups.set(n, []), groups.get(n)); }
    else if (k === 'f') { const ids = r.map(vert); for (let i = 1; i < ids.length - 1; i++) g.push(ids[0], ids[i], ids[i + 1]); }
  }
  return { pos, nor, uv, groups: [...groups].filter(([, ix]) => ix.length) };
};

const pack = ({ pos, nor, uv, groups }) => {
  const idx = groups.flatMap(([, ix]) => ix);
  const bin = Buffer.concat([new Float32Array(pos), new Float32Array(nor), new Float32Array(uv), new Uint32Array(idx)].map((a) => Buffer.from(a.buffer)));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]); }
  return { bin, meta: { verts: pos.length / 3, index: idx.length, min, max } };
};

if (process.argv[2] === '--selftest') {
  const o = parseObj('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvt 0 0\nvn 0 0 1\nusemtl a\nf 1/1/1 2/1/1 3/1/1 4/1/1\nusemtl b\nf 1/1/1 3/1/1 4/1/1');
  console.assert(o.pos.length === 12 && o.groups.length === 2 && o.groups[0][1].length === 6 && o.groups[1][1].length === 3, 'obj parse');
  console.assert(parseMtl('newmtl a\nKd 1 0 0\nmap_Kd abc')['a'].map === 'abc', 'mtl parse');
  const { meta } = pack(o);
  console.assert(meta.verts === 4 && meta.max[1] === 1, 'pack');
  console.log('selftest ok');
} else if (/^\w{3,20}$/.test(process.argv[2] || '')) {
  const r = await fetch('https://users.roblox.com/v1/usernames/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usernames: [process.argv[2]], excludeBannedUsers: false }) });
  const u = (await r.json()).data?.[0];
  if (!u) { console.log(`no Roblox user named ${process.argv[2]}`); process.exit(1); }
  console.log(`${u.name} (userId ${u.id})\n1. Open while signed in to roblox.com:  https://thumbnails.roblox.com/v1/users/avatar-3d?userId=${u.id}\n2. Copy "imageUrl", then run:  node tools/avatar.mjs "<imageUrl>"`);
} else if (process.argv[2]) {
  const arg = process.argv[2];
  let j = /^https?:/.test(arg) ? JSON.parse(await get(arg)) : JSON.parse(await readFile(arg, 'utf8'));
  if (j.imageUrl) j = JSON.parse(await get(j.imageUrl));
  const [obj, mtl] = await Promise.all([get(j.obj), get(j.mtl)]);
  await mkdir(new URL('raw/', OUT), { recursive: true });
  await writeFile(new URL('raw/avatar.obj', OUT), obj);
  await writeFile(new URL('raw/avatar.mtl', OUT), mtl);
  const mats = parseMtl(mtl), parsed = parseObj(obj), texFile = new Map();
  for (const [name] of parsed.groups) {
    const h = mats[name]?.map;
    if (h && !texFile.has(h)) { const f = `avatar-tex${texFile.size}.png`; await writeFile(new URL(f, OUT), await get(h, 'buf')); texFile.set(h, f); }
  }
  const { bin, meta } = pack(parsed);
  meta.groups = parsed.groups.map(([name, ix]) => ({ count: ix.length, tex: texFile.get(mats[name]?.map) || null, kd: mats[name]?.kd || [1, 1, 1] }));
  await writeFile(new URL('avatar.bin', OUT), bin);
  await writeFile(new URL('avatar.json', OUT), JSON.stringify(meta));
  console.log(`avatar: ${meta.verts} verts, ${meta.groups.length} materials, ${texFile.size} textures -> models/`);
} else console.log('usage: node tools/avatar.mjs <RobloxUsername | avatar-3d imageUrl | saved.json> | --selftest');
