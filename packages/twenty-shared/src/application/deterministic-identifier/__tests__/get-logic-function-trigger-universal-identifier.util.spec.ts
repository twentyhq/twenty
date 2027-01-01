import { getLogicFunctionTriggerUniversalIdentifier } from '@/application/deterministic-identifier/get-logic-function-trigger-universal-identifier.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const LOGIC_FUNCTION = '22222222-2222-4222-8222-222222222222';

describe('getLogicFunctionTriggerUniversalIdentifier', () => {
  it('derives a deterministic id from the logic function and trigger type within its application', () => {
    expect(
      getLogicFunctionTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
        triggerType: 'CRON',
      }),
    ).toBe('84bd0d16-387d-5ef1-adcf-952b453db2fe');
  });

  it('gives each trigger type of a logic function its own identifier', () => {
    expect(
      getLogicFunctionTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
        triggerType: 'DATABASE_EVENT',
      }),
    ).toBe('4483dccc-03f3-5c68-8adc-327b0b607584');
  });
});
