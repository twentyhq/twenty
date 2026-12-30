import { getLogicFunctionTriggerTag } from 'src/engine/core-modules/application/application-content/utils/get-logic-function-trigger-tag.util';

describe('getLogicFunctionTriggerTag', () => {
  it.each([
    ['APP_EVENT', 'APP_EVENT'],
    ['DATABASE_EVENT', 'DATABASE_EVENT'],
    ['ROUTE', 'HTTP_ROUTE'],
    ['CRON', 'CRON'],
  ] as const)('should tag a %s trigger as %s', (triggerType, tag) => {
    expect(
      getLogicFunctionTriggerTag({
        logicFunction: { workflowActionTriggerSettings: null },
        triggerTypes: [triggerType],
      }),
    ).toBe(tag);
  });

  it('should tag a logic function that only runs as a workflow action', () => {
    expect(
      getLogicFunctionTriggerTag({
        logicFunction: { workflowActionTriggerSettings: {} },
        triggerTypes: [],
      }),
    ).toBe('WORKFLOW_ACTION');
  });

  it('should return null without any trigger', () => {
    expect(
      getLogicFunctionTriggerTag({ logicFunction: {}, triggerTypes: [] }),
    ).toBeNull();
  });
});
