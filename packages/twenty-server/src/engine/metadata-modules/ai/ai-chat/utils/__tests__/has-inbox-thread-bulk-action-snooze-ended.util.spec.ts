import { InboxActionTarget } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action-target.enum';
import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';
import { hasInboxThreadBulkActionSnoozeEnded } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-inbox-thread-bulk-action-snooze-ended.util';

const ONE_MINUTE_IN_MILLISECONDS = 60_000;

describe('hasInboxThreadBulkActionSnoozeEnded', () => {
  it('is true for a snooze whose time has passed', () => {
    expect(
      hasInboxThreadBulkActionSnoozeEnded({
        type: 'updateInboxState',
        action: InboxAction.SNOOZE,
        target: InboxActionTarget.CHANNEL,
        snoozedUntil: new Date(
          Date.now() - ONE_MINUTE_IN_MILLISECONDS,
        ).toISOString(),
      }),
    ).toBe(true);
  });

  it('is false for a snooze whose time is still ahead', () => {
    expect(
      hasInboxThreadBulkActionSnoozeEnded({
        type: 'updateInboxState',
        action: InboxAction.SNOOZE,
        target: InboxActionTarget.PERSONAL,
        snoozedUntil: new Date(
          Date.now() + ONE_MINUTE_IN_MILLISECONDS,
        ).toISOString(),
      }),
    ).toBe(false);
  });

  it('is false for actions that carry no snooze', () => {
    expect(
      hasInboxThreadBulkActionSnoozeEnded({
        type: 'updateInboxState',
        action: InboxAction.ARCHIVE,
        target: InboxActionTarget.CHANNEL,
        snoozedUntil: null,
      }),
    ).toBe(false);
    expect(
      hasInboxThreadBulkActionSnoozeEnded({
        type: 'assign',
        assigneeWorkspaceMemberId: null,
      }),
    ).toBe(false);
  });
});
