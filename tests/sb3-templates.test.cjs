'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('../tools/sb3lib.cjs');

// Read a store-only zip written by tools/sb3lib.cjs
function unzip(buf) {
  const files = {}; let o = 0;
  while (buf.readUInt32LE(o) === 0x04034b50) {
    const size = buf.readUInt32LE(o + 18), nameLen = buf.readUInt16LE(o + 26), extra = buf.readUInt16LE(o + 28);
    const name = buf.slice(o + 30, o + 30 + nameLen).toString('utf8');
    files[name] = buf.slice(o + 30 + nameLen + extra, o + 30 + nameLen + extra + size);
    o += 30 + nameLen + extra + size;
  }
  return files;
}
for (const f of ['smart-ai-template.sb3', 'life-ai-template.sb3']) {
  test(`${f} is a loadable Scratch 3 project`, () => {
    const files = unzip(fs.readFileSync(path.join(__dirname, '..', 'templates', f)));
    const project = JSON.parse(files['project.json']);
    assert.deepStrictEqual(validate(project), []);
    assert.ok(project.targets[0].isStage);
    for (const t of project.targets) for (const c of t.costumes) assert.ok(files[c.md5ext], `missing asset ${c.md5ext}`);
    const names = Object.values(project.targets[0].broadcasts);
    for (const m of ['切換畫面', '清除畫面', '進入畫面', '重新開始']) assert.ok(names.includes(m), m);
  });
}
