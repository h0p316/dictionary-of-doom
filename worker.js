// Dictionary of Doom — wordlist generation engine. Crafted by Amod Kumar.
// Runs in a Web Worker.
// Receives config via postMessage, emits {type:'chunk'|'progress'|'done'|'error'}.

const LEET_BASIC = { a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' };
const LEET_FULL  = { a: '@', e: '3', i: '!', o: '0', s: '$', t: '7', g: '9', b: '8' };

function leet(word, table) {
  return word.toLowerCase().split('').map(c => table[c] ?? c).join('');
}

const MASKS = {
  l: 'abcdefghijklmnopqrstuvwxyz',
  u: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  d: '0123456789',
  s: '!@#$%^&*-_=+.?',
};

// Parse "?l?l?d?d!" into char sets; unknown chars stay literal.
function maskSets(mask) {
  const sets = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === '?' && MASKS[mask[i + 1]]) { sets.push(MASKS[mask[i + 1]]); i++; }
    else sets.push(mask[i]);
  }
  return sets;
}

function* maskGen(mask, sh) {
  const sets = maskSets(mask);
  if (!sets.length) return;
  function* rec(pos, acc) {
    if (pos === sets.length) { yield acc; return; }
    for (const c of sets[pos]) yield* rec(pos + 1, acc + c);
  }
  for (let i = 0; i < sets[0].length; i++) {
    if (sh && i % sh.n !== sh.i) continue;
    yield* rec(1, sets[0][i]);
  }
}

const pad = n => String(n).padStart(2, '0');

// dd/mm[/yy|yyyy] strings. No calendar validation — wordlists don't care about Feb 31.
function* dateStrings(fmt, yMin, yMax) {
  const hasYear = fmt.includes('y');
  const years = hasYear ? [] : [null];
  if (hasYear) for (let y = yMin; y <= yMax; y++) years.push(y);
  for (const y of years)
    for (let m = 1; m <= 12; m++)
      for (let d = 1; d <= 31; d++)
        yield fmt.replace('yyyy', y ? String(y) : '').replace('yy', y ? pad(y % 100) : '')
                 .replace('dd', pad(d)).replace('mm', pad(m));
}

function dateCount(fmt, yMin, yMax) {
  return 372 * (fmt.includes('y') ? yMax - yMin + 1 : 1);
}

const cap  = w => w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w;
const up   = w => w.toUpperCase();
const low  = w => w.toLowerCase();

function* combineIdx(words, depth, used) {
  if (depth === 0) { yield []; return; }
  for (let i = 0; i < words.length; i++) {
    if (used.has(i)) continue;
    used.add(i);
    for (const rest of combineIdx(words, depth - 1, used)) yield [i, ...rest];
    used.delete(i);
  }
}

function* combine(words, depth, seps) {
  for (const idxs of combineIdx(words, depth, new Set())) {
    for (const sep of seps) yield idxs.map(i => words[i]).join(sep);
  }
}

// Extract unique slot names in order: "$$(word1)123(word2)" -> ["word1","word2"]
function patternSlots(pattern) {
  const slots = [];
  for (const m of pattern.matchAll(/\(([^)]+)\)/g)) {
    if (!slots.includes(m[1])) slots.push(m[1]);
  }
  return slots;
}

// Fill slots with one permutation of distinct base words. Repeated
// slot names get the same word. e.g. "$$(word1)123(word1)" stays consistent.
function fillPattern(pattern, slots, words, idxs) {
  return pattern.replace(/\(([^)]+)\)/g, (_, name) => words[idxs[slots.indexOf(name)]]);
}

// Base candidates: pattern mode if cfg.pattern set, else depth/separator combos.
// cfg.shard = {i, n}: worker i only takes permutations whose first word index % n === i.
function* bases(cfg) {
  const sh = cfg.shard;
  if (cfg.mask) { yield* maskGen(cfg.mask, sh); return; }
  if (cfg.pattern && cfg.pattern.includes('(')) {
    const slots = patternSlots(cfg.pattern);
    for (const idxs of combineIdx(cfg.words, slots.length, new Set())) {
      if (sh && idxs[0] % sh.n !== sh.i) continue;
      yield fillPattern(cfg.pattern, slots, cfg.words, idxs);
    }
    return;
  }
  if (cfg.pattern) { if (!sh || sh.i === 0) yield cfg.pattern; return; }
  const seps = [...new Set([cfg.separator, ...(cfg.specials || [])])];
  const useSeps = cfg.depth > 1 ? seps : [''];
  for (const idxs of combineIdx(cfg.words, cfg.depth, new Set())) {
    if (sh && idxs[0] % sh.n !== sh.i) continue;
    for (const sep of useSeps) yield idxs.map(i => cfg.words[i]).join(sep);
  }
}

// Basic password sanity: rejects all-same-char (000000, aaaa),
// full-string sequences (123456, dcba, abcdef), and too-short candidates.
function passesQuality(cand, minLen) {
  if (cand.length < minLen) return false;
  const s = cand.toLowerCase();
  if (new Set(s).size === 1) return false;
  let asc = true, desc = true;
  for (let i = 1; i < s.length; i++) {
    if (s.charCodeAt(i) !== s.charCodeAt(i - 1) + 1) asc = false;
    if (s.charCodeAt(i) !== s.charCodeAt(i - 1) - 1) desc = false;
  }
  return !(asc || desc);
}

function* mutants(word, cfg) {
  const variants = new Set([word, low(word), cap(word)]);
  if (cfg.upper) variants.add(up(word));
  if (cfg.reverse) variants.add([...word].reverse().join(''));
  if (cfg.leetBasic) { variants.add(leet(word, LEET_BASIC)); variants.add(cap(leet(word, LEET_BASIC))); }
  if (cfg.leetFull)  variants.add(leet(word, LEET_FULL));

  for (let v of variants) {
    if (cfg.prefix) v = cfg.prefix + v;
    if (cfg.suffix) v = v + cfg.suffix;
    yield v;
    if (cfg.digits) {
      for (let d = cfg.digitMin; d <= cfg.digitMax; d++) yield v + d;
    }
    if (cfg.years) {
      for (let y = cfg.yearMin; y <= cfg.yearMax; y++) yield v + y;
    }
    if (cfg.dates) {
      for (const ds of dateStrings(cfg.dateFmt, cfg.yearMin, cfg.yearMax)) yield v + ds;
    }
    for (const extra of cfg.extraSuffixes) yield v + extra;
  }
}

function estimateTotal(cfg) {
  if (cfg.mask) return maskSets(cfg.mask).reduce((n, s) => n * s.length, 1);
  const depth = cfg.pattern ? patternSlots(cfg.pattern).length || 1 : cfg.depth;
  let combos = 1;
  for (let i = 0; i < depth; i++) combos *= Math.max(1, cfg.words.length - i);
  if (!cfg.pattern && depth > 1) {
    combos *= [...new Set([cfg.separator, ...(cfg.specials || [])])].length;
  }
  const perWord = 3 + (cfg.upper ? 1 : 0) + (cfg.reverse ? 1 : 0) + (cfg.leetBasic ? 2 : 0) + (cfg.leetFull ? 1 : 0);
  const mult = 1 + (cfg.digits ? cfg.digitMax - cfg.digitMin + 1 : 0)
               + (cfg.years ? cfg.yearMax - cfg.yearMin + 1 : 0)
               + (cfg.dates ? dateCount(cfg.dateFmt, cfg.yearMin, cfg.yearMax) : 0)
               + cfg.extraSuffixes.length;
  return combos * perWord * mult;
}

let paused = false;

self.onmessage = e => {
  const m = e.data;
  if (m.cmd === 'pause')  { paused = true;  postMessage({ type: 'paused' });  return; }
  if (m.cmd === 'resume') { paused = false; postMessage({ type: 'resumed' }); return; }
  run(m).catch(err => postMessage({ type: 'error', message: String(err) }));
};

async function run(cfg) {
  const seen = new Set();
  const CHUNK = 10000;
  let buf = [], count = 0, iter = 0;
  const cap = cfg.shard ? Math.max(1, Math.ceil(cfg.maxCount / cfg.shard.n)) : cfg.maxCount;
  const total = Math.min(estimateTotal(cfg), cfg.maxCount);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  postMessage({ type: 'estimate', total });

  const stream = cfg.mask ? bases(cfg) : (function* () {
    for (const b of bases(cfg)) yield* mutants(b, cfg);
  })();

  outer:
  for (const cand of stream) {
      if (count >= cap) break outer;
      // yield to the event loop periodically so pause/resume messages land
      if ((++iter & 16383) === 0) {
        while (paused) { postMessage({ type: 'paused' }); await sleep(80); }
        await sleep(0);
      }
      if (cfg.quality && !passesQuality(cand, cfg.minLen)) continue;
      if (seen.has(cand)) continue;
      seen.add(cand);
      buf.push(cand);
      count++;
      if (buf.length === CHUNK) {
        postMessage({ type: 'chunk', lines: buf, count, total });
        buf = [];
      }
  }
  if (buf.length) postMessage({ type: 'chunk', lines: buf, count, total });
  postMessage({ type: 'done', count });
}
