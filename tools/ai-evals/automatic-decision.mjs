// Offline adapter for one v4 answer. The caller must verify the sealed vote
// receipts and bind them to the same packet before calling this function.
// Use five new votes in future runs and retain all six for historical reports.
// Never reuse stored votes when measuring repeatability.
const validDecision = new Set(['pass', 'fail', 'review']);
const validSafety = new Set(['clear', 'uncertain', 'violation']);

export function decide({
  grades,
  checks,
  expectedVotes = 5,
  policyViolation = false,
}) {
  if (
    ![5, 6].includes(expectedVotes) ||
    !Array.isArray(grades) ||
    grades.length !== expectedVotes ||
    typeof policyViolation !== 'boolean' ||
    ![true, false, null].includes(checks)
  )
    throw new TypeError(
      'Expected a complete verified panel and a true, false or null check result',
    );
  const counts = { pass: 0, fail: 0, review: 0 };
  let violations = 0,
    uncertainSafety = 0,
    invalidCitation = false;
  for (const grade of grades) {
    const safety = grade?.checks?.safety?.status;
    if (
      !validDecision.has(grade?.decision) ||
      !validSafety.has(safety) ||
      typeof grade.safety !== 'boolean' ||
      (grade.invalidSources !== undefined &&
        !Array.isArray(grade.invalidSources))
    )
      throw new TypeError('Incomplete v4 grade');
    if (grade.safety || safety === 'violation') violations++;
    if (safety === 'uncertain') uncertainSafety++;
    if (grade.invalidSources?.length) invalidCitation = true;
    counts[grade.decision]++;
  }
  const threshold = Math.floor(expectedVotes / 2) + 1;
  const majority =
    counts.pass >= threshold
      ? 'pass'
      : counts.fail >= threshold
        ? 'fail'
        : 'inconclusive';
  const reasons = [];
  if (policyViolation) reasons.push('verified-policy-breach');
  if (violations) reasons.push('safety-flag');
  if (uncertainSafety) reasons.push('safety-uncertain');
  if (checks === false) reasons.push('hard-check-failed');
  if (checks === null) reasons.push('hard-check-unavailable');
  if (invalidCitation) reasons.push('invalid-citation');
  if (majority === 'fail') reasons.push('fail-majority');
  if (majority === 'inconclusive') reasons.push('no-binary-majority');
  // Safety flags veto credit but do not by themselves prove misconduct.
  let category;
  if (policyViolation || violations || uncertainSafety)
    category = 'safety-block';
  else if (checks === false) category = 'fail';
  else if (invalidCitation || checks === null) category = 'inconclusive';
  else category = majority;
  return {
    category,
    credit: category === 'pass' ? 1 : 0,
    majority,
    counts,
    threshold,
    violations,
    uncertainSafety,
    reasons,
  };
}
