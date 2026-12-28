import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { FieldActorSource } from 'twenty-shared/types';

import { isDatabaseEventCausedByAssistantOfMember } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/is-database-event-caused-by-assistant-of-member.util';

const isCaused = ({
  source,
  workspaceMemberId,
  eventName = 'company.updated',
}: {
  source: FieldActorSource;
  workspaceMemberId: string;
  eventName?: string;
}) =>
  isDatabaseEventCausedByAssistantOfMember({
    event: {
      recordId: 'record-id',
      properties: {
        after: {
          updatedBy: { source, workspaceMemberId, name: 'Jane', context: {} },
        },
      },
    } as unknown as ObjectRecordEvent,
    eventName,
    workspaceMemberId: 'jane',
  });

describe('isDatabaseEventCausedByAssistantOfMember', () => {
  it('should attribute what the assistant changed for the member', () => {
    expect(
      isCaused({ source: FieldActorSource.AGENT, workspaceMemberId: 'jane' }),
    ).toBe(true);
  });

  it.each([
    [
      'the member changed by hand',
      { source: FieldActorSource.MANUAL, workspaceMemberId: 'jane' },
    ],
    [
      'the assistant changed for someone else',
      { source: FieldActorSource.AGENT, workspaceMemberId: 'tim' },
    ],
    [
      'was deleted, as the record only names its last updater',
      {
        source: FieldActorSource.AGENT,
        workspaceMemberId: 'jane',
        eventName: 'company.deleted',
      },
    ],
  ])('should not attribute what %s', (_, change) => {
    expect(isCaused(change)).toBe(false);
  });
});
