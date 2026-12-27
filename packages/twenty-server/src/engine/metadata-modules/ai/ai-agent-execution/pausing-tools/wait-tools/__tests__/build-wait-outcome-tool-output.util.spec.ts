import { buildWaitOutcomeToolOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/build-wait-outcome-tool-output.util';

describe('buildWaitOutcomeToolOutput', () => {
  it('gives the waiting run the result of the run it handed work to', () => {
    expect(
      buildWaitOutcomeToolOutput({
        type: 'RUN_SETTLED',
        run: { status: 'COMPLETED', result: { response: 'Three leads' } },
      }),
    ).toMatchObject({
      success: true,
      result: { status: 'completed', result: { response: 'Three leads' } },
    });
  });

  it('tells the waiting run why the run it handed work to failed', () => {
    expect(
      buildWaitOutcomeToolOutput({
        type: 'RUN_SETTLED',
        run: { status: 'FAILED', error: 'The model is unavailable' },
      }),
    ).toMatchObject({ success: false, error: 'The model is unavailable' });
  });
});
