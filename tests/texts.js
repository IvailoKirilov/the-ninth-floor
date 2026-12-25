/* Every puzzle, object, item and sentence has a text in both languages. Prints also the numbers used in the documentation.
   node tests/texts.js */
require('./lib').start().then(async ({ p, ok, js, finish }) => {
  const code = require('fs').readdirSync(__dirname + '/../js').filter(f => f !== 'text.js' && f.endsWith('.js')).map(f => require('fs').readFileSync(__dirname + '/../js/' + f, 'utf8')).join('\n');
  const said = [...new Set([...code.matchAll(/\b(?:t|say|speak|once|success)\('(\w+)'/g)].map(m => m[1]).filter(k => !k.endsWith('_')))];
  const r = await js(said => {
    const need = [...said], ids = Object.keys(PUZZLES);
    for (const id of ids) need.push('p_' + id, 'n1_' + id, 'h_' + id);
    for (const id of ids) for (const i of PUZZLES[id].gives || []) if (ITEM_MODELS[i]) need.push('i_' + i, 'd_' + i);
    for (const el of document.querySelectorAll('#world [data-id]')) if (!el.dataset.id.startsWith('knob-')) need.push('o_' + el.dataset.id);
    for (const n of ENDINGS) need.push(`end${n}T`, `end${n}B`);
    return { missing: need.filter(k => !TEXT[k]), half: Object.keys(TEXT).filter(k => !Array.isArray(TEXT[k]) || TEXT[k].length < 2 || !TEXT[k][0] || !TEXT[k][1]), objects: document.querySelectorAll('#world [data-id]').length, puzzles: MAIN.length, optional: ids.length - MAIN.length, effects: ids.filter(i => !EFFECTS[i]) };
  }, said);
  ok(!r.missing.length, `${said.length} sentences in the code, missing: ${r.missing.join(', ') || 'none'}`); ok(!r.half.length, 'both languages: ' + (r.half.join(', ') || 'yes')); ok(!r.effects.length, 'every puzzle has an effect ' + r.effects);
  ok(true, `${r.objects} objects, ${r.puzzles} puzzles, ${r.optional} optional`); await finish();
}).catch(e => { console.log('CRASH', e.stack.slice(0, 600)); process.exit(1); });
