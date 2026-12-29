import { getWorkflowTriggerUniversalIdentifier } from '@/application/deterministic-identifier/get-workflow-trigger-universal-identifier.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const WORKFLOW = '22222222-2222-4222-8222-222222222222';

describe('getWorkflowTriggerUniversalIdentifier', () => {
  it('derives a deterministic id from the workflow and trigger type within its application', () => {
    expect(
      getWorkflowTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        workflowUniversalIdentifier: WORKFLOW,
        triggerType: 'CRON',
      }),
    ).toBe('84bd0d16-387d-5ef1-adcf-952b453db2fe');
  });

  it('gives each trigger type of a workflow its own identifier', () => {
    expect(
      getWorkflowTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        workflowUniversalIdentifier: WORKFLOW,
        triggerType: 'DATABASE_EVENT',
      }),
    ).toBe('4483dccc-03f3-5c68-8adc-327b0b607584');
  });
});
