'use strict';
// Ford–Johnson merge-insertion sort. Comparator values: -1 preferred, 0 tied, +1 less preferred.
const Ranker = (() => {
    const clone = x => JSON.parse(JSON.stringify(x));
    const parse = text => [...new Set(text.split(/\r?\n/).map(s => s.trim()).filter(Boolean))];
    // Fisher–Yates: create a random permutation without mutating the input list.
    function shuffle(items, random = Math.random) {
        const shuffled = items.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
    const tiers = ['Love', 'Like', 'Neutral', 'Dislike'];
    const worst = n => {
        let sum = 0;
        for (let k = 1; k <= n; k++) sum += Math.ceil(Math.log2(3 * k / 4));
        return sum || 0;
    };

    function* compare(a, b, dsu) {
        if (dsu.find(a) === dsu.find(b)) return 0;
        const c = yield {
            a,
            b
        };
        if (c === 0) dsu.join(a, b);
        return c;
    }

    function* sort(items, dsu) {
        if (items.length < 2) return items.slice();
        const pairs = new Map(),
            anchors = [];
        for (let i = 0; i + 1 < items.length; i += 2) {
            let a = items[i],
                b = items[i + 1];
            if ((yield* compare(a, b, dsu)) < 0)[a, b] = [b, a];
            pairs.set(a, b);
            anchors.push(a);
        }
        const ordered = yield* sort(anchors, dsu);
        const chain = [pairs.get(ordered[0]), ...ordered];
        const pending = ordered.map(a => ({
            a,
            b: pairs.get(a)
        }));
        if (items.length % 2) pending.push({
            a: null,
            b: items.at(-1)
        });
        // Jacobsthal order: 3,2,5,4,11,10,... (one-based), then reverse any tail.
        let last = 1,
            prev = 1,
            j = 3;
        while (last < pending.length) {
            const end = Math.min(j, pending.length);
            for (let i = end - 1; i >= last; i--) {
                const {
                    a,
                    b
                } = pending[i];
                let lo = 0,
                    hi = a === null ? chain.length : chain.indexOf(a);
                while (lo < hi) {
                    const mid = Math.floor((lo + hi) / 2);
                    if ((yield* compare(b, chain[mid], dsu)) <= 0) hi = mid;
                    else lo = mid + 1;
                }
                chain.splice(lo, 0, b);
            }
            last = end;
            [prev, j] = [j, j + 2 * prev];
        }
        return chain;
    }

    function* groups(items) {
        const parent = new Map(items.map(x => [x, x]));
        const dsu = {
            find(x) {
                let root = x;
                while (parent.get(root) !== root) root = parent.get(root);
                while (parent.get(x) !== x) {
                    const next = parent.get(x);
                    parent.set(x, root);
                    x = next;
                }
                return root;
            },
            join(a, b) {
                parent.set(this.find(a), this.find(b));
            }
        };
        const ordered = yield* sort(items, dsu), byRoot = new Map();
        for (const x of ordered) {
            const root = dsu.find(x);
            if (!byRoot.has(root)) byRoot.set(root, []);
            byRoot.get(root).push(x);
        }
        return [...byRoot.values()];
    }

    function* rank(names, buckets, settings) {
        const output = [];
        for (let t = 0; t < buckets.length; t++) {
            const bucket = buckets[t];
            if (!bucket.length) continue;
            if (!settings[t]) {
                output.push(bucket.slice());
                continue;
            }
            const sorter = groups(bucket);
            let step = sorter.next();
            while (!step.done) {
                step = sorter.next(yield {
                    ...step.value,
                    tier: buckets.length > 1 ? t : null
                });
            }
            output.push(...step.value);
        }
        return output;
    }
    const start = (names, mode) => ({
        names: [...names],
        mode,
        assignments: [],
        settings: null,
        answers: []
    });

    function bucketize(s) {
        if (s.mode === 'precise') return [s.names.map((_, i) => i)];
        const b = tiers.map(() => []);
        s.assignments.forEach((t, i) => b[t].push(i));
        return b;
    }

    function replay(s) {
        const buckets = bucketize(s),
            settings = s.mode === 'precise' ? [true] : s.settings;
        const g = rank(s.names, buckets, settings);
        let step = g.next();
        for (const c of s.answers) {
            if (step.done) throw Error('Invalid saved decisions');
            step = g.next(c);
        }
        return {
            g,
            step
        };
    }

    function view(s) {
        if (s.mode === 'quick' && s.assignments.length < s.names.length) return {
            stage: 'tiers',
            index: s.assignments.length
        };
        if (s.mode === 'quick' && !s.settings) return {
            stage: 'config',
            buckets: bucketize(s)
        };
        const {
            step
        } = replay(s);
        return step.done ? {
            stage: 'results',
            groups: step.value
        } : {
            stage: 'compare',
            ...step.value
        };
    }

    function rows(s, groups) {
        let rank = 1;
        return groups.flatMap(g => {
            const out = g.map(i => ({
                rank,
                name: s.names[i]
            }));
            rank += g.length;
            return out;
        });
    }

    function totalWorst(s) {
        const b = bucketize(s),
            settings = s.mode === 'precise' ? [true] : s.settings || tiers.map(() => true);
        return b.reduce((n, x, i) => n + (settings[i] ? worst(x.length) : 0), 0);
    }

    function rng(seed) {
        return () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
    }
    // Sample plausible strict preference decisions, then show the observed range.
    // The exact total depends on answers and may be lower when draws are chosen.
    function estimate(s, samples = 16) {
        const cap = Math.max(0, totalWorst(s) - s.answers.length);
        if (!cap) return [0, 0];
        const rand = rng(87231 + s.names.length * 13 + s.answers.length);
        let lo = Infinity,
            hi = 0;
        for (let i = 0; i < samples; i++) {
            const {
                g,
                step: first
            } = replay(s);
            let step = first,
                count = 0;
            while (!step.done) {
                count++;
                step = g.next(rand() < 0.5 ? -1 : 1);
            }
            lo = Math.min(lo, count);
            hi = Math.max(hi, count);
        }
        return [lo, Math.max(lo, hi)];
    }
    const cache = new Map();

    function initialEstimate(n) {
        if (n < 2) return [0, 0];
        if (cache.has(n)) return cache.get(n);
        const s = start(Array.from({
            length: n
        }, (_, i) => String(i)), 'precise');
        const e = estimate(s, n > 300 ? 8 : 24);
        cache.set(n, e);
        return e;
    }
    return {
        clone,
        parse,
        shuffle,
        tiers,
        worst,
        groups,
        start,
        bucketize,
        replay,
        view,
        rows,
        totalWorst,
        estimate,
        initialEstimate
    };
})();
if (typeof module !== 'undefined') module.exports = Ranker;
