import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { FieldActorSource } from 'twenty-shared/types';

import { isDatabaseEventCausedByAssistantOfMember } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/is-database-event-caused-by-assistant-of-member.util';

const isCaused = (source: FieldActorSource, workspaceMemberId: string) =>
  isDatabaseEventCausedByAssistantOfMember({
    event: {
      recordId: 'record-id',
      workspaceMemberId,
      actor: { source, context: {} },
      properties: {},
    } as unknown as ObjectRecordEvent,
    workspaceMemberId: 'jane',
  });

describe('isDatabaseEventCausedByAssistantOfMember', () => {
  it('should attribute what the assistant changed for the member', () => {
    expect(isCaused(FieldActorSource.AGENT, 'jane')).toBe(true);
  });

  it.each([
    ['the member changed by hand', FieldActorSource.MANUAL, 'jane'],
    ['the assistant changed for someone else', FieldActorSource.AGENT, 'tim'],
  ])('should not attribute what %s', (_, source, workspaceMemberId) => {
    expect(isCaused(source, workspaceMemberId)).toBe(false);
  });
});
