import { getCoreLogicFunctionTriggerLabels } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTriggerLabels';

const NO_TRIGGERS = {
  cronTriggerSettings: null,
  databaseEventTriggerSettings: null,
  httpRouteTriggerSettings: null,
  serverRouteTriggerSettings: null,
  toolTriggerSettings: null,
  workflowActionTriggerSettings: null,
};

const getLabels = (
  triggers: Partial<Parameters<typeof getCoreLogicFunctionTriggerLabels>[0]>,
) =>
  getCoreLogicFunctionTriggerLabels({ ...NO_TRIGGERS, ...triggers }).map(
    ({ message }) => message,
  );

describe('getCoreLogicFunctionTriggerLabels', () => {
  it('returns nothing for a function without a trigger', () => {
    expect(getLabels({})).toEqual([]);
  });

  it('lists every way the function can be triggered', () => {
    expect(
      getLabels({
        cronTriggerSettings: { pattern: '0 * * * *' },
        serverRouteTriggerSettings: {},
        toolTriggerSettings: { inputSchema: {} },
      }),
    ).toEqual(['Server route', 'Cron', 'AI tool']);
  });
});
