import { pathToFileURL } from 'node:url';
import { runEval } from '../../.claude/hillclimb/_shared/harness.mjs';

export const syntheticCases = () =>
  Array.from({ length: 61 }, (_, index) => ({
    id: index === 0 ? 'synthetic/0' : `synthetic-` + index,
    prompt: 'Synthetic counter ' + index,
    ...(index % 4 === 1 ? { rubric: 'The final count is one.' } : {}),
    simulateFailure: index === 2,
  }));

export function syntheticHooks(cases) {
  let counter;
  return {
    runnerUrl: import.meta.url,
    loadCases: async () => cases,
    isolateCase: async () => {
      counter = 0;
    },
    stopApp: async () => {},
    async runCase(input, context) {
      counter++;
      const output = input.simulateFailure ? '' : String(counter);
      return {
        model: context.model,
        output,
        status: 'ok',
        usage: { input_tokens: 0, output_tokens: 0 },
        platform_error: Number(input.simulateFailure),
        transcript: [
          { role: 'user', content: input.prompt },
          { role: 'tool_call', name: 'increment', content: '{}' },
          { role: 'assistant', content: output },
        ],
      };
    },
    async gradeCase(input, run) {
      const checks = Number(counter === 1);
      const behavior = 1 - run.platform_error;
      return {
        grade: {
          checks,
          behavior,
          rubric: null,
          pass: input.rubric ? null : checks * behavior,
        },
        explanation: { checks: 'counter' },
      };
    },
    perfFrom: (run) => ({ platform_error: run.platform_error }),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runEval(syntheticHooks(syntheticCases()));
}
