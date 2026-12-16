import { type ObjectRecordDiff } from '@/database-events/object-record-diff';
import { type ActorMetadata } from '@/types/composite-types/actor.composite-type';

type Properties<T> = {
  updatedFields?: string[];
  before?: T;
  after?: T;
  diff?: Partial<ObjectRecordDiff<T>>;
};

export class ObjectRecordBaseEvent<T = object> {
  // Assigned once when the event is emitted and kept by every consumer and retry, so receivers can deduplicate
  eventId: string;
  recordId: string;
  userId?: string;
  userWorkspaceId?: string;
  workspaceMemberId?: string;
  actor?: Pick<ActorMetadata, 'source' | 'context'>;
  properties: Properties<T>;
}
