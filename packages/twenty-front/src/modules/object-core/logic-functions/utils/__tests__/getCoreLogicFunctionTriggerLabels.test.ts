import { TriggerType } from '~/generated-metadata/graphql';
import { getCoreLogicFunctionTriggerLabels } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTriggerLabels';

const NO_TRIGGERS = {
  triggerTypes: [],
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
        triggerTypes: [TriggerType.APP_EVENT, TriggerType.CRON],
        serverRouteTriggerSettings: {},
        toolTriggerSettings: { inputSchema: {} },
      }),
    ).toEqual(['Server route', 'Cron', 'App event', 'AI tool']);
  });
});
