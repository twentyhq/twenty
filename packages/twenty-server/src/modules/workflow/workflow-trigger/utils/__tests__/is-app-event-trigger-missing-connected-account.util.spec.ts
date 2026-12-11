import { isAppEventTriggerMissingConnectedAccount } from 'src/modules/workflow/workflow-trigger/utils/is-app-event-trigger-missing-connected-account.util';

type Input = Parameters<typeof isAppEventTriggerMissingConnectedAccount>[0];

const CONNECTION_EVENT = {
  applicationId: 'linkedin-application-id',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: { type: 'string', format: 'connection' },
    },
  },
} as Input['event'];

const isMissing = ({
  connectedAccountId,
  workflowApplicationId = 'workspace-application-id',
  event = CONNECTION_EVENT,
}: {
  connectedAccountId?: string;
  workflowApplicationId?: string;
  event?: Input['event'];
}) =>
  isAppEventTriggerMissingConnectedAccount({
    trigger: {
      settings: { eventUniversalIdentifier: 'event-id', connectedAccountId },
    } as Input['trigger'],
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
        event: {
          applicationId: 'linkedin-application-id',
          schema: { type: 'object', properties: {} },
        } as Input['event'],
      }),
    ).toBe(false);
  });

  it('should leave an unknown event to the other activation checks', () => {
    expect(
      isAppEventTriggerMissingConnectedAccount({
        trigger: {
          settings: { eventUniversalIdentifier: 'event-id' },
        } as Input['trigger'],
        workflowApplicationId: 'workspace-application-id',
        event: undefined,
      }),
    ).toBe(false);
  });
});
