const assert = require('node:assert/strict');
const R = require('./engine.js');
assert.deepEqual(R.parse(' A\nB\nA\n\nC '), ['A', 'B', 'C']);
const original = ['A', 'B', 'C', 'D'];
const shuffled = R.shuffle(original, () => 0);
assert.deepEqual(shuffled, ['B', 'C', 'D', 'A']);
assert.deepEqual(original, ['A', 'B', 'C', 'D']);
assert.deepEqual([...shuffled].sort(), [...original].sort());
for (const mode of ['quick', 'precise']) {
    const session = R.start(shuffled, mode);
    assert.deepEqual(JSON.parse(JSON.stringify(session)).names, shuffled);
}

function solve(order, cmp) {
    const g = R.groups(order);
    let step = g.next(),
        count = 0;
    while (!step.done) {
        const {
            a,
            b
        } = step.value;
        step = g.next(cmp(a, b));
        count++;
        assert(count <= R.worst(order.length));
    }
    return {
        groups: step.value,
        count
    };
}

function* perms(a, i = 0) {
    if (i === a.length) {
        yield a.slice();
        return;
    }
    for (let j = i; j < a.length; j++) {
        [a[i], a[j]] = [a[j], a[i]];
        yield* perms(a, i + 1);
        [a[i], a[j]] = [a[j], a[i]];
    }
}
for (let n = 2; n <= 8; n++) {
    const items = Array.from({
        length: n
    }, (_, i) => i);
    let max = 0;
    for (const order of perms(items.slice())) {
        const s = solve(order, (a, b) => Math.sign(a - b));
        assert.deepEqual(s.groups.flat(), items);
        max = Math.max(max, s.count);
    }
    assert.equal(max, R.worst(n));
}
for (let n = 2; n <= 160; n++) {
    const items = Array.from({
        length: n
    }, (_, i) => i);
    const random = items.slice().sort((a, b) => Math.sin(a * 31) - Math.sin(b * 31));
    const strict = solve(random, (a, b) => Math.sign(a - b));
    assert.deepEqual(strict.groups.flat(), items);
    const tied = solve(random, (a, b) => Math.sign(a % 4 - b % 4));
    assert.equal(tied.groups.length, Math.min(n, 4));
    assert.equal(tied.groups.flat().length, n);
    for (const [i, g] of tied.groups.entries()) assert(g.every(x => x % 4 === i));
    assert.equal(solve(items, () => 0).groups.length, 1);
}
let s = R.start(['a', 'b', 'c', 'd', 'e', 'f'], 'quick');
assert.equal(R.view(s).stage, 'tiers');
s.assignments = [0, 1, 1, 3, 0, 0];
assert.equal(R.view(s).stage, 'config');
s.settings = [true, false, false, true];
let v = R.view(s);
while (v.stage === 'compare') {
    s.answers.push(v.a < v.b ? -1 : 1);
    s = JSON.parse(JSON.stringify(s));
    v = R.view(s);
}
assert.equal(v.stage, 'results');
assert.deepEqual(R.rows(s, v.groups), [{
    rank: 1,
    name: 'a'
}, {
    rank: 2,
    name: 'e'
}, {
    rank: 3,
    name: 'f'
}, {
    rank: 4,
    name: 'b'
}, {
    rank: 4,
    name: 'c'
}, {
    rank: 6,
    name: 'd'
}]);
const quick = R.start(['a', 'b', 'c', 'd'], 'quick');
quick.assignments = [0, 0, 0, 0];
quick.settings = [false, false, false, false];
assert.deepEqual(R.rows(quick, R.view(quick).groups).map(r => r.rank), [1, 1, 1, 1]);
assert.deepEqual(R.estimate(quick), [0, 0]);
for (let n = 2; n < 90; n++) {
    let s = R.start(Array.from({
        length: n
    }, (_, i) => String(i)), 'precise');
    let v = R.view(s);
    while (v.stage === 'compare') {
        const [lo, hi] = R.estimate(s, 2);
        assert(lo >= 1 && hi >= lo && hi <= R.totalWorst(s) - s.answers.length);
        s.answers.push(v.a < v.b ? -1 : 1);
        v = R.view(s);
    }
    assert.deepEqual(v.groups.flat(), s.names.map((_, i) => i));
}
console.log('Passed exhaustive small permutations, Ford–Johnson worst-case bounds, ties, tier settings, replay and estimates.');
