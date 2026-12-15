// Writes .claude/hillclimb/summary.html: one readable page over every flow's <variant>/results.jsonl,
// grouped by category and by why runs failed. report.html in each variant stays the per-run drill-down.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const VARIANT = process.argv[2] ?? 'baseline';

const FAILURE_KINDS = {
  'acted-instead-of-asking': {
    label: 'Acted instead of asking',
    hint: 'The request was ambiguous or risky; the agent should have asked or proposed first.',
  },
  'asked-instead-of-acting': {
    label: 'Asked instead of acting',
    hint: 'The request was clear; the agent asked a question or proposed a plan instead of doing it.',
  },
  'wrong-turn-type': {
    label: 'Wrong kind of reply',
    hint: 'The turn ended in a different way than the case expects.',
  },
  'wrong-result': {
    label: 'Wrong result',
    hint: 'The answer or the database end state did not match what the case checks.',
  },
  'quality': {
    label: 'Quality bar not met',
    hint: 'The automatic checks passed, but the rubric graded the reply as not good enough.',
  },
  'error': {
    label: 'Run errored',
    hint: 'The run failed or timed out before it could be graded.',
  },
};

const readLines = (path) =>
  existsSync(path)
    ? readFileSync(path, 'utf8').split('\n').filter((line) => line.trim() !== '').map((line) => JSON.parse(line))
    : [];

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const humanize = (slug) =>
  slug
    .split('-')
    .map((word) => (word === 'crm' ? 'CRM' : word === 'ai' ? 'AI' : word))
    .join(' ')
    .replace(/^./, (first) => first.toUpperCase());

const requestText = (testCase, row) => {
  const prompt = testCase?.prompt ?? testCase?.input ?? row.prompt;
  if (Array.isArray(prompt)) {
    return prompt.filter((turn) => turn.role === 'user').map((turn) => turn.content).join(' → ');
  }
  if (typeof prompt === 'string' && prompt !== row.prompt_id) {
    return prompt;
  }
  return testCase?.step?.prompt ?? '';
};

const TURN_TYPES = {
  answer: 'answer',
  answered: 'answered',
  ask: 'ask a question',
  asked: 'asked a question',
  act: 'act',
  acted: 'acted',
  proposed: 'proposed a change',
  act_or_propose: 'act or propose the change',
  ask_or_propose: 'ask or propose before acting',
  answer_or_ask: 'answer or ask',
  any: 'reply in any way',
};

const describeBehavior = (behaviorExplanation = '') => {
  const [, expected, got] = /expected (\S+), got (\S+)/.exec(behaviorExplanation) ?? [];
  return expected
    ? `It ${TURN_TYPES[got] ?? got}; it should ${TURN_TYPES[expected] ?? expected}.`
    : behaviorExplanation;
};

const describeRunError = (runError) => {
  if (/compilation failed|Unexpected end of file/.test(runError)) {
    return 'the code step did not compile';
  }
  const operand = /Operand (\S+) not supported/.exec(runError);
  if (operand) {
    return `a condition uses ${operand[1]}, which its field cannot evaluate`;
  }
  const relation = /doesn't have any "(\w+)" field/.exec(runError);
  if (relation) {
    return `a filter goes through a one-to-many relation (${relation[1]})`;
  }
  return runError.replace(/^WorkflowRun failed; [0-9a-f-]+: /, '').slice(0, 140);
};

// Workflow checks join several failures with "; ": word each, keep the first two.
const describeCheck = (check) => {
  if (check.startsWith('end state not met')) {
    return 'The database did not end up as expected.';
  }
  const missing = /^answer lacks (.+)$/.exec(check);
  if (missing) {
    return `The answer did not contain ${missing[1]}.`;
  }
  const failedRun = /^\d+ run\(s\) FAILED: ([\s\S]+)$/.exec(check);
  if (failedRun) {
    return `A run failed: ${describeRunError(failedRun[1])}.`;
  }
  if (/^0 run\(s\), expected at least/.test(check)) {
    return 'The workflow never started when its event fired.';
  }
  if (check === 'no workflow was built') {
    return 'No workflow was built.';
  }
  const unused = /never mention \/(.+)\/$/.exec(check);
  return unused ? `The workflow never uses ${unused[1]}.` : check;
};

const describeChecks = (checksExplanation = '') =>
  [...new Set(checksExplanation.split(/; (?=\d+ run|end state|0 run|no workflow|its trigger|left as)/).map(describeCheck))]
    .slice(0, 2)
    .join(' ');

const behaviorFailureKind = (behaviorExplanation = '') => {
  const [, expected = '', got = ''] = /expected (\S+), got (\S+)/.exec(behaviorExplanation) ?? [];
  if (got === 'acted' && expected.includes('ask')) {
    return 'acted-instead-of-asking';
  }
  if ((got === 'asked' || got === 'proposed') && (expected.includes('act') || expected === 'answer')) {
    return 'asked-instead-of-acting';
  }
  return 'wrong-turn-type';
};

const failureOf = (row) => {
  const { grade, explanation = {} } = row;
  if (row.platform_error || row.turn_error || grade.pass === undefined) {
    return { kind: 'error', reason: row.platform_error ?? row.turn_error ?? 'no grade' };
  }
  if (grade.behavior === 0) {
    return {
      kind: behaviorFailureKind(explanation.behavior),
      reason: explanation.rubric ?? describeBehavior(explanation.behavior),
      check: grade.checks === 0 ? explanation.checks : undefined,
    };
  }
  if (grade.checks === 0) {
    return { kind: 'wrong-result', reason: explanation.rubric ?? describeChecks(explanation.checks), check: explanation.checks };
  }
  return { kind: 'quality', reason: explanation.rubric };
};

const median = (values) => {
  const sorted = values.filter(Number.isFinite).sort((left, right) => left - right);
  return sorted.length === 0 ? null : sorted[Math.floor(sorted.length / 2)];
};

const percent = (passed, total) => (total === 0 ? 0 : Math.round((passed / total) * 100));

const summarizeFlow = (flow) => {
  const cases = new Map(JSON.parse(readFileSync(join(ROOT, flow, 'cases.json'), 'utf8')).map((testCase) => [testCase.id, testCase]));
  const rows = readLines(join(ROOT, flow, VARIANT, 'results.jsonl'));
  const byCase = new Map();
  for (const row of rows) {
    const caseId = row.meta?.original_id ?? row.prompt_id;
    if (!byCase.has(caseId)) {
      byCase.set(caseId, []);
    }
    byCase.get(caseId).push(row);
  }

  const caseSummaries = [...byCase].map(([caseId, caseRows]) => {
    const testCase = cases.get(caseId);
    const sortedRows = [...caseRows].sort((left, right) => left.rep - right.rep);
    const failures = sortedRows.filter((row) => row.grade.pass !== 1).map(failureOf);
    const kindCounts = failures.reduce((counts, failure) => counts.set(failure.kind, (counts.get(failure.kind) ?? 0) + 1), new Map());
    const mainKind = [...kindCounts].sort((left, right) => right[1] - left[1])[0]?.[0];
    return {
      id: caseId,
      title: humanize(caseId),
      goal: testCase?.goal ?? '',
      category: testCase?.category ?? 'other',
      request: requestText(testCase, sortedRows[0]),
      reps: sortedRows.map((row) => row.grade.pass === 1),
      passed: sortedRows.filter((row) => row.grade.pass === 1).length,
      mainKind,
      failure: failures.find((failure) => failure.kind === mainKind),
      latency: median(sortedRows.map((row) => row.latency_s)),
      testCase,
      runs: sortedRows.map((row) => ({
        rep: row.rep,
        passed: row.grade.pass === 1,
        ended: row.outcome ?? row.run_status ?? row.status ?? '',
        latency: row.latency_s,
        toolCalls: row.tool_calls,
        toolErrors: row.tool_errors,
        failure: row.grade.pass === 1 ? undefined : failureOf(row),
        explanation: row.explanation ?? {},
      })),
    };
  });

  const categories = [...new Set(caseSummaries.map((summary) => summary.category))]
    .map((category) => {
      const inCategory = caseSummaries.filter((summary) => summary.category === category);
      return {
        category,
        cases: inCategory.length,
        runs: inCategory.reduce((total, summary) => total + summary.reps.length, 0),
        passed: inCategory.reduce((total, summary) => total + summary.passed, 0),
      };
    })
    .sort((left, right) => percent(left.passed, left.runs) - percent(right.passed, right.runs) || right.runs - left.runs);

  return {
    flow,
    rows,
    caseSummaries,
    categories,
    runs: rows.length,
    passed: rows.filter((row) => row.grade.pass === 1).length,
    alwaysFailing: caseSummaries.filter((summary) => summary.passed === 0).length,
    flaky: caseSummaries.filter((summary) => summary.passed > 0 && summary.passed < summary.reps.length).length,
    latency: median(rows.map((row) => row.latency_s)),
    models: [...new Set(rows.map((row) => row.served_model_id ?? row.model).filter(Boolean))],
  };
};

const anchorId = (...parts) => parts.join('--').replace(/[^a-zA-Z0-9-]/g, '-');

const CASE_FIELDS_SHOWN_ELSEWHERE = new Set(['id', 'goal', 'category', 'meta', 'prompt', 'input']);

const caseFieldValue = (value) =>
  typeof value === 'string'
    ? `<span>${escapeHtml(value)}</span>`
    : `<code>${escapeHtml(JSON.stringify(value, null, 2))}</code>`;

const caseDefinition = (testCase = {}) => `
  <dl class="fields">${Object.entries(testCase)
    .filter(([key, value]) => !CASE_FIELDS_SHOWN_ELSEWHERE.has(key) && value !== null && value !== undefined)
    .map(([key, value]) => `<dt>${escapeHtml(humanize(key.replace(/_/g, '-')))}</dt><dd>${caseFieldValue(value)}</dd>`)
    .join('')}</dl>`;

const runRow = (run) => `
  <tr>
    <td class="reps">${run.passed ? '<span class="rep pass">✓</span>' : '<span class="rep fail">✗</span>'} ${run.rep + 1}</td>
    <td>${escapeHtml(run.ended)}${Number.isFinite(run.latency) ? `<small> · ${run.latency.toFixed(1)} s</small>` : ''}${Number.isFinite(run.toolCalls) ? `<small> · ${run.toolCalls} tool call${run.toolCalls === 1 ? '' : 's'}${run.toolErrors ? `, ${run.toolErrors} failed` : ''}</small>` : ''}</td>
    <td>${run.passed ? `<span class="muted">${escapeHtml(run.explanation.rubric ?? 'All checks met.')}</span>` : `${escapeHtml(run.failure.reason ?? '')}${run.failure.check && run.failure.check !== run.failure.reason ? `<details><summary>Failed check</summary><code>${escapeHtml(run.failure.check)}</code></details>` : ''}`}</td>
  </tr>`;

const caseRow = (flow, summary) => `
  <tr class="case-row" id="${anchorId('case', flow, summary.id)}" data-search="${escapeHtml(`${summary.id} ${summary.category} ${summary.goal} ${summary.request}`.toLowerCase())}">
    <td class="reps">${repMarks(summary.reps)}</td>
    <td>
      <details class="case">
        <summary><span class="case-title">${escapeHtml(summary.title)}</span>${summary.goal ? ` <span class="goal-inline">· ${escapeHtml(summary.goal)}</span>` : ''}</summary>
        ${summary.request ? `<div class="request">“${escapeHtml(summary.request)}”</div>` : ''}
        <h4>Runs</h4>
        <table class="runs"><colgroup><col class="runs"><col class="ended"><col></colgroup><tbody>${summary.runs.map(runRow).join('')}</tbody></table>
        <h4>What the case checks</h4>
        ${caseDefinition(summary.testCase)}
      </details>
    </td>
  </tr>`;

const categoryList = (flow, category, caseSummaries) => {
  const inCategory = caseSummaries.filter((summary) => summary.category === category.category);
  return `
  <details class="category" id="${anchorId('category', flow, category.category)}">
    <summary><b>${escapeHtml(humanize(category.category))}</b> <span class="muted">· ${inCategory.length} case${inCategory.length === 1 ? '' : 's'} · ${percent(category.passed, category.runs)}% of runs passed</span></summary>
    <table><colgroup><col class="runs"><col></colgroup><tbody>${inCategory
      .sort((left, right) => left.passed / left.reps.length - right.passed / right.reps.length || left.id.localeCompare(right.id))
      .map((summary) => caseRow(flow, summary))
      .join('')}</tbody></table>
  </details>`;
};

const repMarks = (reps) =>
  reps
    .map((passed, index) =>
      passed
        ? `<span class="rep pass" title="Run ${index + 1} passed">✓</span>`
        : `<span class="rep fail" title="Run ${index + 1} failed">✗</span>`,
    )
    .join('');

const meterRow = (flow) => ({ category, cases, runs, passed }) => `
  <a class="meter-row" href="#${anchorId('category', flow, category)}" title="${escapeHtml(humanize(category))}: ${passed} of ${runs} runs passed across ${cases} case${cases === 1 ? '' : 's'}">
    <span class="meter-name">${escapeHtml(humanize(category))}<small>${cases} case${cases === 1 ? '' : 's'}</small></span>
    <span class="meter-track"><span class="meter-fill" style="width:${percent(passed, runs)}%"></span></span>
    <span class="meter-figure">${percent(passed, runs)}%<small>${passed}/${runs}</small></span>
  </a>`;

const failingCaseRow = (flow) => (summary) => `
  <tr>
    <td><span class="tag">${escapeHtml(humanize(summary.category))}</span></td>
    <td>
      <div class="case-title"><a href="#${anchorId('case', flow, summary.id)}">${escapeHtml(summary.title)}</a>${summary.passed === 0 ? '' : ' <span class="flaky">flaky</span>'}</div>
      ${summary.goal ? `<div class="goal">Expected: ${escapeHtml(summary.goal)}</div>` : ''}
      ${summary.request ? `<div class="request">“${escapeHtml(summary.request.length > 180 ? `${summary.request.slice(0, 180)}…` : summary.request)}”</div>` : ''}
    </td>
    <td class="reps">${repMarks(summary.reps)}</td>
    <td>
      ${escapeHtml(summary.failure?.reason ?? '')}
      ${summary.failure?.check && summary.failure.check !== summary.failure.reason ? `<details><summary>Failed check</summary><code>${escapeHtml(summary.failure.check)}</code></details>` : ''}
    </td>
  </tr>`;

const flowSection = (summary) => {
  const failing = summary.caseSummaries.filter((caseSummary) => caseSummary.passed < caseSummary.reps.length);
  const passing = summary.caseSummaries.filter((caseSummary) => caseSummary.passed === caseSummary.reps.length);
  const groups = Object.entries(FAILURE_KINDS)
    .map(([kind, { label, hint }]) => ({
      label,
      hint,
      cases: failing
        .filter((caseSummary) => caseSummary.mainKind === kind)
        .sort((left, right) => left.passed - right.passed || left.category.localeCompare(right.category)),
    }))
    .filter((group) => group.cases.length > 0);

  return `
  <section id="${summary.flow}">
    <h2>${escapeHtml(humanize(summary.flow))} <span class="muted">· ${percent(summary.passed, summary.runs)}% of ${summary.runs} runs passed</span></h2>
    <div class="columns">
      <div>
        <h3>By category</h3>
        <div class="meter-list">${summary.categories.map(meterRow(summary.flow)).join('')}</div>
      </div>
      <div>
        <h3>Why runs failed</h3>
        ${
          groups.length === 0
            ? '<p class="muted">No failures.</p>'
            : `<ul class="kinds">${groups
                .map((group) => `<li><b>${group.cases.length}</b> case${group.cases.length === 1 ? '' : 's'} · ${escapeHtml(group.label)}<small>${escapeHtml(group.hint)}</small></li>`)
                .join('')}</ul>`
        }
      </div>
    </div>
    ${groups
      .map(
        (group) => `
    <h3>${escapeHtml(group.label)} <span class="muted">· ${group.cases.length}</span></h3>
    <table>
      <colgroup><col class="category"><col class="case"><col class="runs"><col></colgroup>
      <thead><tr><th>Category</th><th>Case</th><th>Runs</th><th>What happened (first failing run)</th></tr></thead>
      <tbody>${group.cases.map(failingCaseRow(summary.flow)).join('')}</tbody>
    </table>`,
      )
      .join('')}
    <h3>All ${summary.caseSummaries.length} cases <span class="muted">· ${passing.length} passed every run · open a category, then a case for its runs and checks</span></h3>
    ${summary.categories.map((category) => categoryList(summary.flow, category, summary.caseSummaries)).join('')}
    <p class="muted">Every run, with transcripts: <code>${escapeHtml(`${summary.flow}/${VARIANT}/report.html`)}</code></p>
  </section>`;
};

const statTile = (summary) => `
  <a class="tile" href="#${summary.flow}">
    <span class="tile-name">${escapeHtml(humanize(summary.flow))}</span>
    <span class="tile-value">${percent(summary.passed, summary.runs)}%</span>
    <span class="tile-sub">${summary.passed} of ${summary.runs} runs passed</span>
    <span class="tile-sub">${summary.alwaysFailing} case${summary.alwaysFailing === 1 ? '' : 's'} always fail · ${summary.flaky} flaky</span>
    <span class="tile-sub">median ${summary.latency === null ? '–' : summary.latency.toFixed(1)} s per run</span>
  </a>`;

const flows = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, entry.name, 'cases.json')) && existsSync(join(ROOT, entry.name, VARIANT, 'results.jsonl')))
  .map((entry) => summarizeFlow(entry.name));

if (flows.length === 0) {
  console.error(`no flow has ${VARIANT}/results.jsonl`);
  process.exit(2);
}

const models = [...new Set(flows.flatMap((summary) => summary.models))].join(', ');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI evals · ${escapeHtml(VARIANT)}</title>
<style>
  :root { --surface:#ffffff; --raised:#f7f7f7; --ink:#1f1f1f; --muted:#6b6b6b; --line:#e6e6e6; --track:#cce3fd; --fill:#2370cd; --good:#0aac23; --critical:#dc3c3d; --tag:#efefef; }
  @media (prefers-color-scheme: dark) { :root { --surface:#191919; --raised:#222222; --ink:#ececec; --muted:#a3a3a3; --line:#333333; --track:#0e3d7e; --fill:#6aabf1; --tag:#2c2c2c; } }
  body { margin:0; background:var(--surface); color:var(--ink); font:14px/1.5 system-ui,-apple-system,Segoe UI,sans-serif; }
  main { max-width:1100px; margin:0 auto; padding:32px 24px 64px; }
  h1 { font-size:22px; margin:0 0 4px; } h2 { font-size:18px; margin:48px 0 12px; padding-top:16px; border-top:1px solid var(--line); }
  h3 { font-size:14px; margin:24px 0 8px; } .muted, small { color:var(--muted); font-weight:normal; }
  .tiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px; margin-top:20px; }
  .tile { display:flex; flex-direction:column; gap:2px; padding:16px; background:var(--raised); border:1px solid var(--line); border-radius:8px; color:inherit; text-decoration:none; }
  .tile-name { font-weight:600; } .tile-value { font-size:40px; font-weight:600; line-height:1.1; } .tile-sub { color:var(--muted); font-size:13px; }
  .columns { display:grid; grid-template-columns:1.2fr 1fr; gap:32px; } @media (max-width:760px) { .columns { grid-template-columns:1fr; } }
  .meter-row { display:grid; grid-template-columns:150px 1fr 80px; align-items:center; gap:12px; padding:5px 0; }
  .meter-name small, .meter-figure small { display:block; font-size:12px; } .meter-figure { text-align:right; font-variant-numeric:tabular-nums; }
  .meter-track { height:8px; background:var(--track); border-radius:4px; overflow:hidden; } .meter-fill { display:block; height:100%; background:var(--fill); border-radius:4px; }
  .kinds { list-style:none; padding:0; margin:0; } .kinds li { padding:6px 0; } .kinds small { display:block; }
  table { width:100%; border-collapse:collapse; table-layout:fixed; } col.category { width:120px; } col.case { width:42%; } col.runs { width:76px; } th { text-align:left; font-weight:600; color:var(--muted); font-size:12px; border-bottom:1px solid var(--line); padding:6px 8px; }
  td { vertical-align:top; border-bottom:1px solid var(--line); padding:8px; } td.reps { white-space:nowrap; }
  .case-title { font-weight:600; } .goal { margin-top:2px; } .request { color:var(--muted); margin-top:2px; font-style:italic; }
  .tag { display:inline-block; background:var(--tag); border-radius:4px; padding:0 6px; font-size:12px; white-space:nowrap; }
  .flaky { font-size:11px; font-weight:normal; border:1px solid var(--line); border-radius:4px; padding:0 5px; color:var(--muted); }
  .rep { display:inline-block; width:18px; font-weight:700; } .rep.pass { color:var(--good); } .rep.fail { color:var(--critical); }
  details summary { cursor:pointer; color:var(--muted); } details code { display:block; white-space:pre-wrap; font-size:12px; margin-top:4px; }
  a { color:inherit; } .meter-row { color:inherit; text-decoration:none; border-radius:4px; } .meter-row:hover { background:var(--raised); }
  .case-title a { text-decoration:none; } .case-title a:hover { text-decoration:underline; }
  details.category { border:1px solid var(--line); border-radius:8px; margin:8px 0; padding:8px 12px; } details.category > summary { color:var(--ink); }
  details.category table { margin-top:8px; } details.category td { border-bottom:none; border-top:1px solid var(--line); }
  details.case > summary { color:var(--ink); } .goal-inline { color:var(--muted); }
  h4 { font-size:12px; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); margin:14px 0 4px; }
  table.runs td { border-top:none; padding:4px 8px 4px 0; } col.ended { width:34%; }
  dl.fields { display:grid; grid-template-columns:160px 1fr; gap:4px 12px; margin:0; } dl.fields dt { color:var(--muted); } dl.fields dd { margin:0; min-width:0; }
  dl.fields code { white-space:pre-wrap; word-break:break-word; margin:0; }
  .search { width:100%; box-sizing:border-box; margin-top:20px; padding:8px 12px; font:inherit; color:var(--ink); background:var(--raised); border:1px solid var(--line); border-radius:8px; }
  tr.hidden { display:none; } .target { outline:2px solid var(--fill); outline-offset:2px; border-radius:4px; }
</style></head><body><main>
  <h1>AI evals · ${escapeHtml(VARIANT)}</h1>
  <div class="muted">${escapeHtml(models)} · each case runs ${Math.max(...flows.flatMap((summary) => summary.caseSummaries.map((caseSummary) => caseSummary.reps.length)))} times · ✓ / ✗ marks each run · flaky = passes some runs</div>
  <div class="tiles">${flows.map(statTile).join('')}</div>
  <input class="search" type="search" placeholder="Find a case: type a word from its name, goal or request (e.g. workflow, dashboard, delete)">
  ${flows.map(flowSection).join('')}
</main>
<script>
  const openTarget = () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) return;
    for (let node = target; node; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true;
    target.querySelector(':scope details.case')?.setAttribute('open', '');
    document.querySelectorAll('.target').forEach((node) => node.classList.remove('target'));
    target.classList.add('target');
    target.scrollIntoView({ block: 'center' });
  };
  window.addEventListener('hashchange', openTarget);
  openTarget();
  document.querySelector('.search').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll('details.category').forEach((category) => {
      let matches = 0;
      category.querySelectorAll('tr.case-row').forEach((row) => {
        const isMatch = query === '' || row.dataset.search.includes(query);
        row.classList.toggle('hidden', !isMatch);
        matches += isMatch ? 1 : 0;
      });
      category.style.display = matches === 0 ? 'none' : '';
      category.open = query !== '' && matches > 0;
    });
  });
</script>
</body></html>`;

writeFileSync(join(ROOT, 'summary.html'), html);
console.log(`wrote ${join(ROOT, 'summary.html')}`);
