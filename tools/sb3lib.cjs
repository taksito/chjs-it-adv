// Minimal Scratch 3 project builder (no dependencies).
// Describe scripts with small helper functions, then write a real .sb3 file
// and the matching scratchblocks text (used to draw the blocks on the web pages).
'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');

/* ---------- node helpers ---------- */
const node = (op, inputs = {}, fields = {}, sb = '', extra = {}) => ({ kind: 'block', op, inputs, fields, sb, ...extra });
const inp = (t, v, extra = {}) => ({ t, v, ...extra });
const V = name => ({ kind: 'var', name });
const L = name => ({ kind: 'list', name });

// statements
const whenFlag = () => node('event_whenflagclicked', {}, {}, 'when flag clicked', { hat: true });
const whenKey = key => node('event_whenkeypressed', {}, { KEY_OPTION: [key, null] }, `when [${key} v] key pressed`, { hat: true });
const whenClicked = () => node('event_whenthisspriteclicked', {}, {}, 'when this sprite clicked', { hat: true });
const whenReceive = msg => node('event_whenbroadcastreceived', {}, { BROADCAST_OPTION: { bcast: msg } }, `when I receive [${msg} v]`, { hat: true });
const whenClone = () => node('control_start_as_clone', {}, {}, 'when I start as a clone', { hat: true });
const broadcast = msg => node('event_broadcast', { BROADCAST_INPUT: inp('bcast', msg) }, {}, `broadcast [${msg} v]`);
const broadcastWait = msg => node('event_broadcastandwait', { BROADCAST_INPUT: inp('bcast', msg) }, {}, `broadcast [${msg} v] and wait`);
const setVar = (name, v) => node('data_setvariableto', { VALUE: inp('text', v) }, { VARIABLE: { variable: name } }, ctx => `set [${name} v] to ${ctx.r(v, 'text')}`);
const changeVar = (name, v) => node('data_changevariableby', { VALUE: inp('num', v) }, { VARIABLE: { variable: name } }, ctx => `change [${name} v] by ${ctx.r(v, 'num')}`);
const addList = (item, list) => node('data_addtolist', { ITEM: inp('text', item) }, { LIST: { list } }, ctx => `add ${ctx.r(item, 'text')} to [${list} v]`);
const clearList = list => node('data_deletealloflist', {}, { LIST: { list } }, `delete all of [${list} v]`);
const replaceItem = (idx, list, item) => node('data_replaceitemoflist', { INDEX: inp('int', idx), ITEM: inp('text', item) }, { LIST: { list } }, ctx => `replace item ${ctx.r(idx, 'num')} of [${list} v] with ${ctx.r(item, 'text')}`);
const ifThen = (cond, body) => node('control_if', { CONDITION: inp('bool', cond), SUBSTACK: inp('stack', body) }, {}, ctx => `if ${ctx.b(cond)} then\n${ctx.s(body)}end`);
const ifElse = (cond, a, b) => node('control_if_else', { CONDITION: inp('bool', cond), SUBSTACK: inp('stack', a), SUBSTACK2: inp('stack', b) }, {}, ctx => `if ${ctx.b(cond)} then\n${ctx.s(a)}else\n${ctx.s(b)}end`);
const forever = body => node('control_forever', { SUBSTACK: inp('stack', body) }, {}, ctx => `forever\n${ctx.s(body)}end`, { cap: true });
const repeat = (n, body) => node('control_repeat', { TIMES: inp('posint', n), SUBSTACK: inp('stack', body) }, {}, ctx => `repeat ${ctx.r(n, 'num')}\n${ctx.s(body)}end`);
const repeatUntil = (cond, body) => node('control_repeat_until', { CONDITION: inp('bool', cond), SUBSTACK: inp('stack', body) }, {}, ctx => `repeat until ${ctx.b(cond)}\n${ctx.s(body)}end`);
const wait = s => node('control_wait', { DURATION: inp('pos', s) }, {}, ctx => `wait ${ctx.r(s, 'num')} seconds`);
const waitUntil = cond => node('control_wait_until', { CONDITION: inp('bool', cond) }, {}, ctx => `wait until ${ctx.b(cond)}`);
const stopThis = () => node('control_stop', {}, { STOP_OPTION: ['this script', null] }, 'stop [this script v]', { mutation: { tagName: 'mutation', children: [], hasnext: 'false' }, cap: true });
const say = x => node('looks_say', { MESSAGE: inp('text', x) }, {}, ctx => `say ${ctx.r(x, 'text')}`);
const sayFor = (x, s) => node('looks_sayforsecs', { MESSAGE: inp('text', x), SECS: inp('num', s) }, {}, ctx => `say ${ctx.r(x, 'text')} for ${ctx.r(s, 'num')} seconds`);
const show = () => node('looks_show', {}, {}, 'show');
const hide = () => node('looks_hide', {}, {}, 'hide');
const goFront = () => node('looks_gotofrontback', {}, { FRONT_BACK: ['front', null] }, 'go to [front v] layer');
const switchBackdrop = x => node('looks_switchbackdropto', { BACKDROP: inp('menu', x, { menu: 'looks_backdrops', field: 'BACKDROP' }) }, {}, ctx => `switch backdrop to ${typeof x === 'object' ? ctx.r(x) : `[${x} v]`}`);
const gotoXY = (x, y) => node('motion_gotoxy', { X: inp('num', x), Y: inp('num', y) }, {}, ctx => `go to x: ${ctx.r(x, 'num')} y: ${ctx.r(y, 'num')}`);
const penClear = () => node('pen_clear', {}, {}, 'erase all', { ext: 'pen' });
const penDown = () => node('pen_penDown', {}, {}, 'pen down', { ext: 'pen' });
const penUp = () => node('pen_penUp', {}, {}, 'pen up', { ext: 'pen' });
const penColor = hex => node('pen_setPenColorToColor', { COLOR: inp('color', hex) }, {}, `set pen color to [${hex}]`, { ext: 'pen' });
const penSize = n => node('pen_setPenSizeTo', { SIZE: inp('num', n) }, {}, ctx => `set pen size to ${ctx.r(n, 'num')}`, { ext: 'pen' });
const ask = q => node('sensing_askandwait', { QUESTION: inp('text', q) }, {}, ctx => `ask ${ctx.r(q, 'text')} and wait`);
const call = proc => node('procedures_call', {}, {}, `${proc} :: custom`, { proc });
const define = (proc, body, warp = false) => ({ kind: 'define', proc, body, warp });

// reporters / booleans
const rep = (op, inputs, fields, sb) => node(op, inputs, fields, sb, { reporter: true });
const item = (idx, list) => rep('data_itemoflist', { INDEX: inp('int', idx) }, { LIST: { list } }, ctx => `(item ${ctx.r(idx, 'num')} of [${list} v])`);
const len = list => rep('data_lengthoflist', {}, { LIST: { list } }, `(length of [${list} v])`);
const answer = () => rep('sensing_answer', {}, {}, '(answer)');
const join = (...parts) => parts.reduce((a, b) => rep('operator_join', { STRING1: inp('text', a), STRING2: inp('text', b) }, {}, ctx => `(join ${ctx.r(a, 'text')} ${ctx.r(b, 'text')})`));
const math = (op, sym) => (a, b) => rep(op, { NUM1: inp('num', a), NUM2: inp('num', b) }, {}, ctx => `(${ctx.r(a, 'num')} ${sym} ${ctx.r(b, 'num')})`);
const add = math('operator_add', '+'), sub = math('operator_subtract', '-'), mul = math('operator_multiply', '*'), div = math('operator_divide', '/'), mod = math('operator_mod', 'mod');
const round = a => rep('operator_round', { NUM: inp('num', a) }, {}, ctx => `(round ${ctx.r(a, 'num')})`);
const cmp = (op, sym) => (a, b) => rep(op, { OPERAND1: inp('text', a), OPERAND2: inp('text', b) }, {}, ctx => `<${ctx.r(a, 'text')} ${sym} ${ctx.r(b, 'text')}>`, { bool: true });
const eq = cmp('operator_equals', '='), gt = cmp('operator_gt', '>'), lt = cmp('operator_lt', '<');
const and = (a, b) => rep('operator_and', { OPERAND1: inp('bool', a), OPERAND2: inp('bool', b) }, {}, ctx => `<${ctx.b(a)} and ${ctx.b(b)}>`);
const or = (a, b) => rep('operator_or', { OPERAND1: inp('bool', a), OPERAND2: inp('bool', b) }, {}, ctx => `<${ctx.b(a)} or ${ctx.b(b)}>`);
const not = a => rep('operator_not', { OPERAND: inp('bool', a) }, {}, ctx => `<not ${ctx.b(a)}>`);

/* ---------- assets ---------- */
const escXml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONT = "font-family=\"Microsoft JhengHei, PingFang TC, Noto Sans TC, sans-serif\"";
function buttonSvg(text, color = '#4c97ff', w = 150, h = 54) {
  const fs_ = Math.min(24, Math.floor((w - 20) / Math.max(2, [...text].length)));
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="14" fill="${color}" stroke="#ffffff" stroke-width="3"/><text x="${w / 2}" y="${h / 2 + fs_ * 0.36}" text-anchor="middle" font-size="${fs_}" font-weight="bold" fill="#ffffff" ${FONT}>${escXml(text)}</text></svg>` };
}
function dotSvg(color = '#ffffff00', r = 4) {
  return { w: r * 2, h: r * 2, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r * 2}" height="${r * 2}" viewBox="0 0 ${r * 2} ${r * 2}"><circle cx="${r}" cy="${r}" r="${r}" fill="${color}"/></svg>` };
}
function badgeSvg(text, color = '#855cd6') {
  const w = 96, h = 40;
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="18" fill="${color}"/><text x="${w / 2}" y="27" text-anchor="middle" font-size="18" font-weight="bold" fill="#fff" ${FONT}>${escXml(text)}</text></svg>` };
}
function backdropSvg(title, subtitle, color, extra = '') {
  return { w: 480, h: 360, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><rect width="480" height="360" fill="#f7f4ec"/><rect width="480" height="64" fill="${color}"/><text x="24" y="42" font-size="26" font-weight="bold" fill="#ffffff" ${FONT}>${escXml(title)}</text><text x="24" y="92" font-size="15" fill="#4a5a60" ${FONT}>${escXml(subtitle)}</text>${extra}</svg>` };
}

/* ---------- serializer ---------- */
function buildProject(spec) {
  let n = 0; const id = p => `${p}${(++n).toString(36)}`;
  const stageVars = {}, stageLists = {}, broadcasts = {};
  const varIds = {}, listIds = {}, bcastIds = {};
  for (const [name, val] of Object.entries(spec.variables || {})) { varIds[name] = id('v'); stageVars[varIds[name]] = [name, val]; }
  for (const [name, val] of Object.entries(spec.lists || {})) { listIds[name] = id('l'); stageLists[listIds[name]] = [name, val]; }
  const bc = name => { if (!bcastIds[name]) { bcastIds[name] = id('b'); broadcasts[bcastIds[name]] = name; } return bcastIds[name]; };
  const extensions = new Set();
  const assets = new Map();
  const costume = (name, a) => {
    const md5 = crypto.createHash('md5').update(a.svg).digest('hex');
    assets.set(`${md5}.svg`, a.svg);
    return { name, bitmapResolution: 1, dataFormat: 'svg', assetId: md5, md5ext: `${md5}.svg`, rotationCenterX: a.w / 2, rotationCenterY: a.h / 2 };
  };
  const sbText = {};

  function compileTarget(t, isStage, layer) {
    const blocks = {}, comments = {};
    const localVars = {}, localVarIds = {};
    for (const [name, val] of Object.entries(t.localVariables || {})) { localVarIds[name] = id('v'); localVars[localVarIds[name]] = [name, val]; }
    const varRef = name => { const vid = localVarIds[name] || varIds[name]; if (!vid) throw new Error(`Unknown variable ${name} in ${t.name}`); return vid; };
    const listRef = name => { if (!listIds[name]) throw new Error(`Unknown list ${name} in ${t.name}`); return listIds[name]; };
    const procs = new Set((t.scripts || []).filter(s => s.kind === 'define').map(s => s.proc));
    const prim = { num: 4, pos: 5, posint: 6, int: 7, text: 10, color: 9 };

    function emitInput(spec_, parentId) {
      const { t: type, v } = spec_;
      if (type === 'stack') { const first = emitStack(v, parentId); return first ? [2, first] : null; }
      if (type === 'bool') { if (!v) return null; return [2, emitBlock(v, parentId)]; }
      if (type === 'bcast') return [1, [11, v, bc(v)]];
      if (type === 'menu') {
        const sid = id('m');
        const literal = typeof v !== 'object';
        blocks[sid] = { opcode: spec_.menu, next: null, parent: parentId, inputs: {}, fields: { [spec_.field]: [literal ? String(v) : '', null] }, shadow: true, topLevel: false };
        if (literal) return [1, sid];
        return [3, reporterValue(v, parentId), sid];
      }
      const code = prim[type];
      if (v === undefined || v === null) return [1, [code, '']];
      if (typeof v !== 'object') return [1, [code, String(v)]];
      return [3, reporterValue(v, parentId), [code, '']];
    }
    function reporterValue(v, parentId) {
      if (v.kind === 'var') return [12, v.name, varRef(v.name)];
      if (v.kind === 'list') return [13, v.name, listRef(v.name)];
      return emitBlock(v, parentId);
    }
    function emitFields(f) {
      const out = {};
      for (const [k, val] of Object.entries(f)) {
        if (val && val.variable) out[k] = [val.variable, varRef(val.variable)];
        else if (val && val.list) out[k] = [val.list, listRef(val.list)];
        else if (val && val.bcast) out[k] = [val.bcast, bc(val.bcast)];
        else out[k] = val;
      }
      return out;
    }
    function emitBlock(b, parentId) {
      if (b.kind !== 'block') throw new Error('Expected block, got ' + JSON.stringify(b).slice(0, 80));
      const bid = id('k');
      if (b.ext) extensions.add(b.ext);
      const blk = { opcode: b.op, next: null, parent: parentId, inputs: {}, fields: emitFields(b.fields), shadow: false, topLevel: false };
      blocks[bid] = blk;
      if (b.op === 'procedures_call') {
        if (!procs.has(b.proc)) throw new Error(`Custom block "${b.proc}" is not defined in ${t.name}`);
        blk.mutation = { tagName: 'mutation', children: [], proccode: b.proc, argumentids: '[]', warp: 'false' };
      }
      if (b.mutation) blk.mutation = b.mutation;
      for (const [k, s] of Object.entries(b.inputs)) { const e = emitInput(s, bid); if (e) blk.inputs[k] = e; }
      if (b.comment) { const cid = id('c'); blk.comment = cid; comments[cid] = { blockId: bid, x: 0, y: 0, width: 260, height: 110, minimized: false, text: b.comment }; }
      return bid;
    }
    function emitStack(list, parentId) {
      let first = null, prev = null;
      for (const b of list || []) {
        const bid = emitBlock(b, prev || parentId);
        if (prev) blocks[prev].next = bid; else first = bid;
        prev = bid;
      }
      return first;
    }
    let y = 20;
    for (const script of t.scripts || []) {
      let topId;
      if (script.kind === 'define') {
        topId = id('d'); const pid = id('p');
        blocks[topId] = { opcode: 'procedures_definition', next: null, parent: null, inputs: { custom_block: [1, pid] }, fields: {}, shadow: false, topLevel: true, x: 20, y };
        blocks[pid] = { opcode: 'procedures_prototype', next: null, parent: topId, inputs: {}, fields: {}, shadow: true, topLevel: false, mutation: { tagName: 'mutation', children: [], proccode: script.proc, argumentids: '[]', argumentnames: '[]', argumentdefaults: '[]', warp: script.warp ? 'true' : 'false' } };
        const first = emitStack(script.body, topId); blocks[topId].next = first;
        if (script.comment) { const cid = id('c'); blocks[topId].comment = cid; comments[cid] = { blockId: topId, x: 480, y, width: 300, height: 140, minimized: false, text: script.comment }; }
      } else {
        topId = emitStack(script, null);
        Object.assign(blocks[topId], { topLevel: true, parent: null, x: 20, y });
      }
      y += 60 + countBlocks(script.kind === 'define' ? script.body : script) * 52;
    }
    // scratchblocks text
    sbText[isStage ? 'Stage' : t.name] = (t.scripts || []).map(s => toScratchblocks(s));
    const target = {
      isStage, name: isStage ? 'Stage' : t.name,
      variables: isStage ? stageVars : localVars, lists: isStage ? stageLists : {}, broadcasts: {},
      blocks, comments, currentCostume: 0,
      costumes: t.costumes.map(([name, a]) => costume(name, a)), sounds: [], volume: 100, layerOrder: layer,
    };
    if (isStage) Object.assign(target, { tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null });
    else Object.assign(target, { visible: t.visible ?? false, x: t.x ?? 0, y: t.y ?? 0, size: t.size ?? 100, direction: 90, draggable: false, rotationStyle: 'all around' });
    return target;
  }

  const stage = compileTarget(spec.stage, true, 0);
  const sprites = spec.sprites.map((s, i) => compileTarget(s, false, i + 1));
  stage.broadcasts = broadcasts; // filled during compilation
  const monitors = (spec.monitors || []).map((m, i) => ({
    id: varIds[m.name], mode: m.mode || 'default', opcode: 'data_variable', params: { VARIABLE: m.name }, spriteName: null,
    value: spec.variables[m.name], width: 0, height: 0, x: m.x ?? 5, y: m.y ?? 5 + i * 27, visible: m.visible ?? true,
    sliderMin: 0, sliderMax: 100, isDiscrete: true,
  }));
  const project = { targets: [stage, ...sprites], monitors, extensions: [...extensions], meta: { semver: '3.0.0', vm: '0.2.0', agent: 'chjs-it-adv tools/sb3lib.cjs' } };
  return { project, assets, sbText };
}
function countBlocks(list) { let c = 0; for (const b of list || []) { c++; for (const s of Object.values(b.inputs || {})) if (s.t === 'stack') c += countBlocks(s.v) + 1; } return c; }

/* ---------- scratchblocks text ---------- */
function toScratchblocks(script) {
  const ctx = {
    r(v, type) {
      if (v === undefined || v === null || v === '') return type === 'num' ? '()' : '[]';
      if (typeof v !== 'object') return type === 'num' && !isNaN(Number(v)) ? `(${v})` : `[${String(v)}]`;
      if (v.kind === 'var') return `(${v.name})`;
      if (v.kind === 'list') return `(${v.name} :: list)`;
      const t = typeof v.sb === 'function' ? v.sb(ctx) : v.sb;
      return t;
    },
    b(v) { if (!v) return '<>'; return typeof v.sb === 'function' ? v.sb(ctx) : v.sb; },
    s(list) { return (list || []).map(line).join(''); },
  };
  const line = b => { const t = typeof b.sb === 'function' ? b.sb(ctx) : b.sb; const [first, ...rest] = t.split('\n'); const c = b.comment ? ` // ${b.comment.replace(/\n/g, ' ')}` : ''; return [first + c, ...rest].join('\n') + '\n'; };
  if (script.kind === 'define') return `define ${script.proc}${script.comment ? ' // ' + script.comment.replace(/\n/g, ' ') : ''}\n` + ctx.s(script.body);
  return ctx.s(script);
}

/* ---------- validation ---------- */
function validate(project) {
  const problems = [];
  for (const t of project.targets) {
    const ids = new Set(Object.keys(t.blocks));
    for (const [bid, b] of Object.entries(t.blocks)) {
      if (b.next && !ids.has(b.next)) problems.push(`${t.name}:${bid} next missing`);
      if (b.next && t.blocks[b.next].parent !== bid) problems.push(`${t.name}:${bid} next.parent mismatch`);
      if (b.parent && !ids.has(b.parent)) problems.push(`${t.name}:${bid} parent missing`);
      if (!b.parent && !b.topLevel) problems.push(`${t.name}:${bid} orphan`);
      for (const [k, v] of Object.entries(b.inputs)) {
        for (const ref of v.slice(1)) if (typeof ref === 'string' && !ids.has(ref)) problems.push(`${t.name}:${bid}.${k} -> ${ref} missing`);
      }
    }
  }
  return problems;
}

/* ---------- zip (store only) ---------- */
const crcTable = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const locals = [], centrals = []; let offset = 0;
  for (const [name, content] of files) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const nameBuf = Buffer.from(name, 'utf8'); const crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(0, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
    locals.push(lh, nameBuf, data);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(0, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    centrals.push(ch, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
function writeSb3(path, spec) {
  const { project, assets, sbText } = buildProject(spec);
  const problems = validate(project);
  if (problems.length) throw new Error('Invalid project:\n' + problems.join('\n'));
  fs.writeFileSync(path, zip([['project.json', JSON.stringify(project)], ...assets]));
  return { project, sbText };
}

module.exports = {
  V, L, whenFlag, whenKey, whenClicked, whenReceive, whenClone, broadcast, broadcastWait, setVar, changeVar, addList, clearList, replaceItem,
  ifThen, ifElse, forever, repeat, repeatUntil, wait, waitUntil, stopThis, say, sayFor, show, hide, goFront, switchBackdrop, gotoXY,
  penClear, penDown, penUp, penColor, penSize, ask, call, define, item, len, answer, join, add, sub, mul, div, mod, round, eq, gt, lt, and, or, not,
  buttonSvg, dotSvg, badgeSvg, backdropSvg, buildProject, writeSb3, validate, zip, crc32, toScratchblocks,
};
