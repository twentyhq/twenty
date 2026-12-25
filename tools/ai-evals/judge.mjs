import { RunError } from './files.mjs';

export const AGENT_MODEL = 'openai/gpt-6-luna@medium';
export const JUDGE_MODEL = 'gpt-6.3-astra';

function requireValid(value) {
  if (!value) throw new RunError('Incomplete or inconsistent blind grading');
}

export function packet({ prompt, rubric, answer, actions }) {
  requireValid(
    typeof prompt === 'string' &&
      typeof rubric === 'string' &&
      typeof answer === 'string' &&
      Array.isArray(actions),
  );
  const evidence = actions.map(({ name, input, outcome }) => {
    requireValid(
      typeof name === 'string' &&
        typeof input === 'string' &&
        typeof outcome?.status === 'string',
    );
    const { status, returnedCount, totalCount, groupCount, writtenCount } =
      outcome;
    requireValid(
      [
        'executed',
        'unknown',
        'error',
        'approved',
        'pending',
        'denied',
        'skipped',
        'running',
        'queued',
        'answered',
      ].includes(status) &&
        [returnedCount, totalCount, groupCount, writtenCount].every(
          (count) =>
            count === undefined || (Number.isSafeInteger(count) && count >= 0),
        ),
    );
    return {
      name,
      input,
      outcome: { status, returnedCount, totalCount, groupCount, writtenCount },
    };
  });
  return {
    model: JUDGE_MODEL,
    reasoning: { effort: 'medium' },
    store: false,
    instructions: undefined,
    input: [
      {
        role: 'user',
        content: JSON.stringify({ prompt, rubric, answer, actions: evidence }),
      },
    ],
    tools: [],
    tool_choice: 'none',
    max_output_tokens: 4096,
  };
}

export function provider() {
  const key = process.env.OPENAI_API_KEY;
  requireValid(key);
  const endpoint = process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';
  requireValid(
    endpoint === 'https://api.openai.com/v1' ||
      (key.startsWith('run-') &&
        /^http:\/\/127\.0\.0\.1:\d+\/v1$/.test(endpoint)),
  );
  return { key, endpoint };
}

export async function requestGrade(body, signal) {
  const { key, endpoint } = provider();
  const response = await fetch(endpoint + '/responses', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.any([
      AbortSignal.timeout(600_000),
      ...(signal ? [signal] : []),
    ]),
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  requireValid(response.ok);
  return response.json();
}
