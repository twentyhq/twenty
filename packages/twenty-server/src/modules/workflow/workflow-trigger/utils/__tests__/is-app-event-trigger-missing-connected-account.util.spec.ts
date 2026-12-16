import { isAppEventTriggerMissingConnectedAccount } from 'src/modules/workflow/workflow-trigger/utils/is-app-event-trigger-missing-connected-account.util';

const CONNECTION_EVENT = {
  applicationId: 'linkedin-application-id',
  schema: {
    properties: {
      connectedAccountId: { type: 'string' as const, format: 'connection' },
    },
  },
};

const isMissing = ({
  connectedAccountId,
  workflowApplicationId = 'workspace-application-id',
  event = CONNECTION_EVENT,
}: {
  connectedAccountId?: string;
  workflowApplicationId?: string;
  event?: typeof CONNECTION_EVENT | { applicationId: string; schema: object };
}) =>
  isAppEventTriggerMissingConnectedAccount({
    connectedAccountId,
    workflowApplicationId,
    event,
  });

describe('isAppEventTriggerMissingConnectedAccount', () => {
  it('should flag a trigger on a connection event of another app with no account', () => {
    expect(isMissing({})).toBe(true);
  });

  it('should accept a trigger that picked an account', () => {
    expect(isMissing({ connectedAccountId: 'account-id' })).toBe(false);
  });

  it('should accept a workflow of the emitting app, which hears every account', () => {
    expect(
      isMissing({ workflowApplicationId: 'linkedin-application-id' }),
    ).toBe(false);
  });

  it('should accept an event without a connection property', () => {
    expect(
      isMissing({
        event: { applicationId: 'linkedin-application-id', schema: {} },
      }),
    ).toBe(false);
  });

  it('should leave an unknown event to the other activation checks', () => {
    expect(
      isAppEventTriggerMissingConnectedAccount({
        connectedAccountId: undefined,
        workflowApplicationId: 'workspace-application-id',
        event: undefined,
      }),
    ).toBe(false);
  });
});
