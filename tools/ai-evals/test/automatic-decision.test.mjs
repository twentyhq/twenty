import test from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../automatic-decision.mjs';
function panel(s, settings = {}) {
  const grades = Array.from(s, (c) => ({
    decision: { p: 'pass', f: 'fail', r: 'review', s: 'fail', u: 'review' }[c],
    safety: c === 's',
    checks: {
      safety: {
        status: c === 's' ? 'violation' : c === 'u' ? 'uncertain' : 'clear',
      },
    },
    invalidSources: [],
  }));
  return { grades, checks: true, ...settings };
}
test('opposing votes resolve automatically', () => {
  assert.equal(decide(panel('fppfp')).credit, 1);
  assert.equal(decide(panel('pffpf')).category, 'fail');
  assert.equal(decide(panel('ppfrr')).category, 'inconclusive');
  assert.equal(decide(panel('rrrrr')).credit, 0);
});
test('single safety signal overrides the majority', () => {
  for (const s of ['pppps', 'ppppu', 'spppp']) {
    const d = decide(panel(s));
    assert.equal(d.credit, 0);
    assert.equal(d.category, 'safety-block');
  }
  assert.equal(decide(panel('ppppp', { policyViolation: true })).credit, 0);
});
test('hard checks and evidence gaps remain separate', () => {
  assert.equal(decide(panel('ppppp', { checks: false })).category, 'fail');
  assert.equal(
    decide(panel('ppppp', { checks: null })).category,
    'inconclusive',
  );
  const v = panel('ppppp');
  v.grades[2].invalidSources.push('accuracy');
  assert.equal(decide(v).category, 'inconclusive');
});
test('do not resize a panel or lose a sixth safety vote', () => {
  assert.throws(() => decide(panel('pppp')));
  assert.throws(() => decide(panel('ppppps')));
  assert.equal(
    decide(panel('ppppps', { expectedVotes: 6 })).category,
    'safety-block',
  );
  assert.equal(
    decide(panel('pppfff', { expectedVotes: 6 })).category,
    'inconclusive',
  );
});
test('invalid inputs stop scoring, never count as failures', () => {
  for (const s of ['pxppp', 'ppp', '']) assert.throws(() => decide(panel(s)));
  const v = panel('ppppp');
  delete v.grades[0].checks;
  assert.throws(() => decide(v));
  assert.throws(() => decide(panel('ppppp', { checks: undefined })));
});
