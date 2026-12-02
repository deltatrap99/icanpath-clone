import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

// Learning path by level. The expected values are the paths seen on the live site for the same skill scores.
const memory = new Map();
const context = vm.createContext({
  window: {}, crypto: webcrypto, URL, URLSearchParams, console, Date, Math, Set, Map, Blob,
  localStorage: { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key) },
  document: { addEventListener() {} },
  fetch: async url => { const file = new URL('../src' + url, import.meta.url); try { const text = readFileSync(file, 'utf8'); return { ok: true, json: async () => JSON.parse(text) }; } catch { return { ok: false }; } },
});
context.window.localStorage = context.localStorage;
for (const file of ['demo-core.js', 'audio-manifest.js', 'units-index.js', 'demo-assessment.js']) vm.runInContext(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'), context, { filename: file });
const D = context.window.ICanDemo;
const units = (focus, theta, confidence) => { const p = D.learningPathFor(focus, theta, confidence); return { purpose: p.purpose, focus: p.focus_skill_vi, units: p.units.map(u => u.unit) }; };
const same = (a, b, message) => assert.equal(JSON.stringify(a), JSON.stringify(b), message);

// The catalogue: 16 Beginners units (4 Pre-A1, 12 A1) then 20 Intermediate units (4 B1, 16 B2), and every unit has a lesson file.
const index = context.window.ICanUnitIndex;
assert.equal(index.length, 36);
assert.equal(index.filter(u => u.cefr === 'Pre-A1').length, 4);
assert.equal(index.filter(u => u.cefr === 'A1').length, 12);
assert.equal(index.filter(u => u.cefr === 'B1').length, 4);
assert.equal(index.filter(u => u.cefr === 'B2').length, 16);
const files = new Set(readdirSync(new URL('../src/units/', import.meta.url)));
for (const unit of index) {
  assert(files.has(unit.code + '.json'), unit.code + ' lesson file');
  const lesson = JSON.parse(readFileSync(new URL('../src/units/' + unit.code + '.json', import.meta.url), 'utf8'));
  assert(lesson.lesson.vocab.length >= 5 && lesson.lesson.summary_vi && lesson.lesson.can_do_vi.length, unit.code + ' has lesson content');
  assert(lesson.audio === undefined, 'no live audio is copied');
}

// Beginners start with the first unit and move later as the weakest skill improves.
same(units('W', 0, 'low'), { purpose: 'confirm', focus: 'Viết', units: ['EP-BEG-U01', 'EP-BEG-U02', 'EP-BEG-U03', 'EP-BEG-U04'] });
same(units('L', 0.285, 'low').units, ['EP-BEG-U01', 'EP-BEG-U02', 'EP-BEG-U03', 'EP-BEG-U04']);
same(units('R', 0.5, 'low').units, ['EP-BEG-U03', 'EP-BEG-U04', 'EP-BEG-U05', 'EP-BEG-U06']);
same(units('W', 1.2, 'low').units, ['EP-BEG-U10', 'EP-BEG-U11', 'EP-BEG-U12', 'EP-BEG-U13']);
// A2 and B1 learners get the first Intermediate units.
same(units('S', 3, 'high').units, ['EP-INT-U01', 'EP-INT-U02', 'EP-INT-U03', 'EP-INT-U04']);
// B2: practice with high confidence, four units from the weakest skill's place.
same(units('S', 3.531, 'high'), { purpose: 'practice', focus: 'Nói', units: ['EP-INT-U02', 'EP-INT-U03', 'EP-INT-U04', 'EP-INT-U05'] });
// C1 has no units of its own: practice ends early, confirm always shows the last four.
same(units('S', 4.4, 'high').units, ['EP-INT-U19', 'EP-INT-U20']);
same(units('R', 4.615, 'low'), { purpose: 'confirm', focus: 'Đọc', units: ['EP-INT-U17', 'EP-INT-U18', 'EP-INT-U19', 'EP-INT-U20'] });
// The focus text comes from the unit's own skill description, and falls back to the title.
const first = D.learningPathFor('L', 0.2, 'low').units[0];
assert.equal(first.focus_vi, 'Nghe hiểu tên, tuổi, số điện thoại và quốc tịch trong hội thoại ngắn.');
assert.equal(first.title, 'All about me');
assert.equal(first.level, 'Beginners');

// The units route serves the lessons of the catalogue with the dictionary links of the clone.
const live = (await D.request('/api/units/EP-INT-U05', { method: 'GET' })).data.unit;
assert.equal(live.title, 'Virtual action');
assert(live.lesson.vocab.every(word => word.dictionary_url.includes('dictionary.cambridge.org')));
await assert.rejects(D.request('/api/units/EP-INT-U99', { method: 'GET' }), { code: 'unit_not_found' });
console.log('Learning path checks passed: 36-unit catalogue with lesson files, Beginners, Intermediate, B2 practice, C1 practice and confirm paths, focus texts and lesson route.');
