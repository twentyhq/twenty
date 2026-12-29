import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { FieldActorSource } from 'twenty-shared/types';

// Covers every conversation of the member, so two of them cannot keep waking each other
export const isDatabaseEventCausedByAssistantOfMember = ({
  event,
  workspaceMemberId,
}: {
  event: Pick<ObjectRecordEvent, 'actor' | 'workspaceMemberId'>;
  workspaceMemberId: string;
}): boolean =>
  event.actor?.source === FieldActorSource.AGENT &&
  event.workspaceMemberId === workspaceMemberId;
