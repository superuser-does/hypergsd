// TZ=UTC node tests/priority-bench.js [baseline checkout] [measured rounds]
// Separate processes keep TiddlyWiki modules and caches local to each revision.
const assert = require('node:assert/strict');
const path = require('node:path');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const tag = '$:/tags/hypergsd/Priorities';
const dashboard = 'GSD/Dashboard';

function worker() {
  const { boot, makeRender, findByClass, findByTag, textOf } = require(path.resolve('tests/lib/harness'));
  const { wiki, doc, $tw } = boot();
  const render = makeRender(wiki, doc, $tw);
  const count = () => wiki.filterTiddlers('[all[shadows+tiddlers]]').length;
  process.send(count());
  process.on('message', ({ target, size, levels, mixed }) => {
    if (target) {
      for (let i = count(); i < target; i++) wiki.addTiddler({ title: 'Padding ' + i });
      wiki.addTiddler({ title: 'Unrelated', text: 'before' });
      assert.equal(count(), target + 1);
      process.send('ready');
      return;
    }
    for (const key of ['D', 'E']) wiki.addTiddler({ title: 'Extra ' + key, tags: levels === 5 ? [tag] : [], 'hgsd-priority-key': key, caption: 'Level ' + key, 'hgsd-priority-short-name': key });
    const names = [];
    for (const [type, status] of [['Action','next'],['Action','waiting'],['Action','future'],['Project','active'],['Project','future']]) {
      for (let i = 0; i < size; i++) {
        const title = `Sample ${type} ${status} ${i}`;
        names.push(title);
        wiki.addTiddler({ title, tags: ['$:/GSD/' + type], gsd_status: status, gsd_complete: 'false', gsd_priority: (mixed ? 'ABCDE' : 'ABC')[(names.length - 1) % (mixed ? 6 : 4)] });
      }
    }
    const title = names[0];
    const results = {};
    const time = (key, fn) => {
      const start = performance.now();
      const value = fn();
      results[key] = performance.now() - start;
      return value;
    };
    const { w, c } = time('render', () => render(dashboard, { variables: { currentTiddler: dashboard } }));
    const rows = () => findByClass(c, 'gsd-list-item-title').map(textOf);
    const order = rows();
    assert.deepEqual([...order].sort(), names.sort());
    const selects = findByClass(c, 'hgsd-priority-select');
    assert.equal(selects.length, names.length);
    const keys = ['', ...'ABCDE'.slice(0, levels)];
    for (const select of selects) assert.deepEqual(findByTag(select, 'option').map(n => n.attributes.value), keys);
    for (const key of keys.slice(1)) {
      assert.equal(findByClass(c, 'hgsd-priority-' + key).length, names.filter(name => wiki.getTiddler(name).fields.gsd_priority === key).length);
    }
    const edit = (key, item, fields) => {
      wiki.addTiddler(new $tw.Tiddler(wiki.getTiddler(item), fields));
      time(key, () => w.refresh({ [item]: { modified: true } }));
    };
    edit('idle', 'Unrelated', { text: String(performance.now()) });
    edit('priority', title, { gsd_priority: 'B' });
    assert.equal(findByClass(c, 'hgsd-priority-B').length, names.filter(name => wiki.getTiddler(name).fields.gsd_priority === 'B').length);
    edit('status', title, { gsd_status: 'waiting' });
    const moved = rows();
    assert.notEqual(moved.indexOf(title), order.indexOf(title));
    process.send({ results, count: count(), order, moved });
  });
}

async function main() {
  const [base, rounds = '15'] = process.argv.slice(2);
  const cases = [ ...(base ? [['before', base, 3]] : []), ['after', '.', 3], ['extra', '.', 5], ['mixed', '.', 5, true] ];
  const workers = cases.map(([, cwd]) => fork(__filename, [], { cwd, env: { ...process.env, TZ: 'UTC' } }));
  const receive = async child => Promise.race([once(child, 'message').then(([data]) => data), new Promise((_, reject) => {
    const fail = () => reject(Error('Benchmark worker exited'));
    child.once('exit', fail);
    child.once('message', () => child.off('exit', fail));
  })]);
  try {
    const target = Math.max(...await Promise.all(workers.map(receive)));
    await Promise.all(workers.map(child => { child.send({ target }); return receive(child); }));
    for (const size of [1, 60]) {
      const times = cases.map(() => ({}));
      let expected;
      for (let round = 0; round < Number(rounds) + 5; round++) {
        for (let j = 0; j < cases.length; j++) {
          const i = (j + round) % cases.length;
          const [, , levels, mixed] = cases[i];
          workers[i].send({ size, levels, mixed });
          const { results, ...actual } = await receive(workers[i]);
          expected ||= actual;
          assert.deepEqual(actual, expected);
          if (round >= 5) for (const [key, ms] of Object.entries(results)) (times[i][key] ||= []).push(ms);
        }
      }
      console.log(`${size * 5} rows, ${expected.count} titles, ${rounds} rounds, median ms`);
      for (const [i, metrics] of times.entries()) console.log(cases[i][0], Object.fromEntries(Object.entries(metrics).map(([key, values]) => [key, +values.sort((a,b) => a-b)[Math.floor(values.length/2)].toFixed(4)])));
    }
  } finally { workers.forEach(child => child.kill()); }
}
if (process.send) worker(); else main().catch(error => { console.error(error); process.exitCode = 1; });
