// Standalone small-instance oracle. No scoring, counting or proof helpers
// are shared with the solver. Run with node tests/oracle.mjs.
import assert from 'node:assert/strict'
import {solve} from '../engine.mjs'

function classify({games, points, target, slots}, outcomes) {
  const score = points.slice()
  games.forEach(([a, b], i) => {
    if (outcomes[i] === 1) {
      score[a]++
      score[b]++
    } else {
      score[outcomes[i] === 0 ? a : b] += 3
    }
  })
  const rivals = score.filter((_, team) => team !== target).sort((x, y) => y - x)
  const boundary = rivals[slots - 1]
  return score[target] > boundary ? 0 : score[target] === boundary ? 1 : 2
}

function enumerate(data) {
  const open = data.locks.flatMap((x, i) => x === -1 ? [i] : [])
  const n = open.length
  assert(n <= 6)
  const counts = [0, 0, 0]
  const labels = new Uint8Array(3 ** n)
  // Encode each partial assignment in base 4, digit 3 meaning unspecified.
  // Each complete result contributes to every subset of its own pins.
  const masks = new Uint8Array(4 ** n)
  const keys = new Uint16Array(2 ** n)
  for (let code = 0; code < labels.length; code++) {
    const outcomes = data.locks.slice()
    for (const [j, i] of open.entries()) outcomes[i] = Math.floor(code / 3 ** j) % 3
    const label = classify(data, outcomes)
    labels[code] = label
    counts[label]++
    keys[0] = 0
    for (const [j, i] of open.entries()) {
      for (let k = 0; k < 2 ** j; k++) {
        keys[k + 2 ** j] = keys[k] + 3 * 4 ** j
        keys[k] += outcomes[i] * 4 ** j
      }
    }
    for (const key of keys) masks[key] |= 1 << label
  }

  const minimum = [Infinity, Infinity, Infinity]
  for (const [key, mask] of masks.entries()) {
    if (mask !== 1 && mask !== 2 && mask !== 4) continue
    let pins = 0
    for (let j = 0; j < n; j++) if (Math.floor(key / 4 ** j) % 4 !== 3) pins++
    const label = Math.log2(mask)
    minimum[label] = Math.min(minimum[label], pins)
  }

  // A context is a triple of table entries that agree at every other game.
  const swings = data.locks.map(() => null)
  for (const [j, i] of open.entries()) {
    const stride = 3 ** j
    let count = 0
    for (let base = 0; base < labels.length; base += 3 * stride) {
      for (let k = base; k < base + stride; k++) {
        if (labels[k] !== labels[k + stride] || labels[k] !== labels[k + 2 * stride]) count++
      }
    }
    swings[i] = count
  }
  return {counts, swings, open, masks, minimum}
}

function check(data, ref, result) {
  const replay = outcomes => {
    assert(Array.isArray(outcomes))
    assert.equal(outcomes.length, data.games.length)
    data.locks.forEach((lock, i) => {
      assert([0, 1, 2].includes(outcomes[i]), 'invalid result')
      if (lock !== -1) assert.equal(outcomes[i], lock, 'changed locked game')
    })
    return classify(data, outcomes)
  }
  assert.deepEqual(result.counts, ref.counts, 'outcome counts')
  assert.equal(result.swings.length, data.games.length)
  assert.equal(result.proofs.length, 3)
  for (const [i, expected] of ref.swings.entries()) {
    const swing = result.swings[i]
    if (expected === null) {
      assert.equal(swing, null)
      continue
    }
    assert.equal(swing.count, expected, 'swing count')
    if (!expected) {
      assert.equal(swing.witness, null)
      continue
    }
    replay(swing.witness)
    const options = [0, 1, 2].map(x => replay(swing.witness.with(i, x)))
    assert(new Set(options).size > 1, 'no swing in witness')
  }
  for (const [label, count] of ref.counts.entries()) {
    const proof = result.proofs[label]
    if (!count) {
      assert.equal(proof, null)
      continue
    }
    const {pins, example, breaks} = proof
    assert.equal(pins.length, ref.minimum[label], 'minimum pin count')
    let key = ref.masks.length - 1
    const seen = new Set()
    for (const pair of pins) {
      assert.equal(pair.length, 2)
      const [i, x] = pair
      assert(ref.open.includes(i) && !seen.has(i) && [0, 1, 2].includes(x), 'invalid pin')
      seen.add(i)
      key -= (3 - x) * 4 ** ref.open.indexOf(i)
    }
    assert.equal(ref.masks[key], 1 << label, 'pins do not force category')
    assert.equal(replay(example), label, 'wrong example')
    for (const [i, x] of pins) assert.equal(example[i], x, 'example ignores pin')
    assert.equal(breaks.length, pins.length)
    for (const [j, outcomes] of breaks.entries()) {
      assert.notEqual(replay(outcomes), label, 'no change after releasing pin')
      for (const [k, [i, x]] of pins.entries()) {
        if (k === j) assert.notEqual(outcomes[i], x)
        else assert.equal(outcomes[i], x, 'other pin changed')
      }
    }
  }
}

function schedule(points, games, target = 0, slots = 1, locks = games.map(() => -1)) {
  return {teams: points.map((_, i) => String.fromCharCode(65 + i)), points, games, target, slots, locks}
}

const australia = schedule([3, 4, 4, 0], [[0, 1], [3, 2]], 0, 2)
const sample = enumerate(australia)
assert.deepEqual(sample.counts, [3, 1, 5])
assert.deepEqual(sample.swings, [3, 1])
assert.deepEqual(sample.minimum, [1, 2, 1])
const correct = solve(structuredClone(australia))
check(australia, sample, correct)
const damage = [
  [r => r.counts.reverse(), /outcome counts/],
  [r => r.swings[0].count++, /swing count/],
  [r => r.swings[1].witness[0] = 0, /no swing in witness/],
  [r => r.proofs[0].pins.push([1, 0]), /minimum pin count/],
  [r => r.proofs[0].pins[0][1] = 2, /pins do not force/],
  [r => r.proofs[1].example[0] = 0, /wrong example/],
  [r => r.proofs[1].breaks[0] = r.proofs[1].example.slice(), /no change after releasing/]
]
for (const [mutate, reason] of damage) {
  const copy = structuredClone(correct)
  mutate(copy)
  assert.throws(() => check(australia, sample, copy), reason)
}

const fixed = [
  australia,
  schedule([0, 0], []),
  schedule([4, 2, 2, 0], [], 1, 3),
  schedule([4, 2, 2, 0], [], 3, 3),
  schedule([1, 1], [[0, 1]]),
  schedule([0, 0, 0], [[0, 1], [1, 2], [2, 0]], 0, 1, [1, 1, 1]),
  schedule([0, 0, 0], [[1, 2], [1, 2], [2, 1]], 0, 2),
  schedule([20, 1, 1, 1], [[1, 2], [2, 3], [3, 1]]),
  schedule([1, 5, 2, 8], Array.from({length:30}, (_, i) => [i % 4, (i + 1) % 4]), 3, 2,
    Array.from({length:30}, (_, i) => i % 5 === 4 ? -1 : i % 3))
]
const seed = 730621
let state = seed
function roll(n) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return Math.floor(n * state / 4294967296)
}
function generate() {
  const n = 2 + roll(11), m = 1 + roll(6), spread = 1 + roll(14)
  const points = Array.from({length:n}, () => roll(spread))
  const games = Array.from({length:m}, () => {
    const a = roll(n)
    return [a, (a + 1 + roll(n - 1)) % n]
  })
  const locks = games.map(() => roll(5) ? -1 : roll(3))
  return schedule(points, games, roll(n), 1 + roll(n - 1), locks)
}
const random = 640
const stats = {seed, random, fixed:fixed.length, completions:0, partialAssignments:0,
  contexts:0, swingWitnesses:0, minimumProofs:0, necessityChecks:0, mutantsRejected:damage.length}
for (let i = 0; i < fixed.length + random; i++) {
  const input = fixed[i] ?? generate()
  try {
    const ref = enumerate(input)
    const result = solve(structuredClone(input))
    check(input, ref, result)
    const n = ref.open.length
    stats.completions += 3 ** n
    stats.partialAssignments += 4 ** n
    stats.contexts += n * 3 ** (n - 1)
    stats.swingWitnesses += ref.swings.filter(x => x > 0).length
    stats.minimumProofs += ref.minimum.filter(Number.isFinite).length
    stats.necessityChecks += ref.minimum.filter(Number.isFinite).reduce((a, b) => a + b, 0)
  } catch (error) {
    console.error(JSON.stringify({seed, i, input}))
    throw error
  }
}
console.log(JSON.stringify(stats))
