import assert from 'node:assert/strict';
import test from 'node:test';
import { SONGS, parse } from './chant.ts';
import { END, START, ageAt, centre, forkAt, landCentre, rise, roads, turns } from './path.ts';
import { FORKS, MEMORIES, PLACES } from './story.ts';
import { land } from './world.ts';

test('the road never jumps, whichever way you turn', () => {
  for (let life = 0; life < 128; life++) {
    turns.length = 0;
    let x = centre(START);
    for (let s = START; s <= END; s++) {
      const k = turns.length;
      if (k < FORKS.length && s >= forkAt(k)) turns.push((life >> k) & 1 ? 1 : -1);
      const next = centre(s);
      assert.ok(Math.abs(next - x) < 0.8, `life ${life} jumps at ${s}`);
      const taken = roads(s).filter((r) => r.taken);
      assert.equal(taken.length, 1);
      assert.ok(Math.abs(taken[0].x - next) < 1e-9);
      x = next;
    }
    assert.equal(turns.length, FORKS.length);
  }
});

test('terrain laid before a choice still meets terrain laid after it', () => {
  turns.length = 0;
  const s = forkAt(0) + 340, before = landCentre(s);
  turns.push(-1);
  assert.equal(landCentre(s), before);
});

test('age only moves forward and hits every fork', () => {
  let a = 0;
  for (let s = START; s <= END + 5; s++) { assert.ok(ageAt(s) >= a); a = ageAt(s); }
  assert.equal(a, 71);
  FORKS.forEach((f, i) => assert.equal(ageAt(forkAt(i)), f.age));
  assert.equal(MEMORIES.length, FORKS.length + 1);
});

test('no hill, from either side of a fork, ever buries a road', () => {
  for (const life of [0, 127, 42, 85, 31]) for (let k = 0; k < FORKS.length; k++) {
    turns.length = 0; for (let j = 0; j <= k; j++) turns.push((life >> j) & 1 ? 1 : -1);
    for (let s = forkAt(k) + 20; s < forkAt(k) + 500; s += 7) for (const r of roads(s)) for (const x of [-5.5, 0, 5.5]) assert.ok(land(r.x + x, s) < rise(s) + 0.05, `life ${life}, fork ${k}, ${s} m`);
  }
});

test('every region has a name and a song that fills its bars', () => {
  assert.deepEqual(Object.keys(SONGS).sort(), Object.keys(PLACES).sort());
  for (const [id, s] of Object.entries(SONGS)) {
    assert.equal(s.beat.length, 8, id);
    for (const line of [parse(s.call), parse(s.reply)]) { assert.equal(line.reduce((n, x) => n + x.len, 0), 8, id); for (const n of line) assert.ok('aoueim'.includes(n.vowel) && Number.isFinite(n.semi), id); }
  }
});
