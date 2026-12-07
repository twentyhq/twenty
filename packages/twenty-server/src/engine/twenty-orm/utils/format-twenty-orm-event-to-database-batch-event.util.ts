import {
  ObjectRecordCreateEvent,
  ObjectRecordDeleteEvent,
  ObjectRecordDestroyEvent,
  ObjectRecordRestoreEvent,
  ObjectRecordUpdateEvent,
  ObjectRecordUpsertEvent,
  type ObjectRecordDiff,
} from 'twenty-shared/database-events';
import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import type { ObjectLiteral } from 'typeorm';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { findActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/find-actor-metadata-from-auth-context.util';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  computeUpdatedFieldsFromDiff,
  objectRecordChangedValues,
} from 'src/engine/core-modules/event-emitter/utils/object-record-changed-values';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import type { FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import {
  TwentyOrmException,
  TwentyOrmExceptionCode,
} from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import { type DatabaseBatchEventInput } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

export const formatTwentyOrmEventToDatabaseBatchEvent = <
  T extends ObjectLiteral,
>({
  action,
  objectMetadataItem,
  flatFieldMetadataMaps,
  workspaceId,
  authContext,
  recordsAfter,
  recordsBefore,
}: {
  action: DatabaseEventAction;
  objectMetadataItem: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  workspaceId: string;
  authContext?: WorkspaceAuthContext;
  recordsAfter?: T[];
  recordsBefore?: T[];
}): DatabaseBatchEventInput<T, DatabaseEventAction> | undefined => {
  const objectMetadataNameSingular = objectMetadataItem.nameSingular;
  const rawAuthContext: RawAuthContext | undefined = authContext;
  const actor = findActorMetadataFromAuthContext(authContext);

  let events: (
    | ObjectRecordDeleteEvent<T>
    | ObjectRecordRestoreEvent<T>
    | ObjectRecordUpdateEvent<T>
    | ObjectRecordCreateEvent<T>
    | ObjectRecordDestroyEvent<T>
    | ObjectRecordUpsertEvent<T>
  )[] = [];

  switch (action) {
    case DatabaseEventAction.CREATED: {
      if (!isDefined(recordsAfter)) {
        throw new Error(
          `recordsAfter is required for ${action.toUpperCase()} action`,
        );
      }

      if (!isNonEmptyArray(recordsAfter)) {
        break;
      }

      events =
        recordsAfter?.map((recordAfter) => {
          const event = new ObjectRecordCreateEvent<T>();

          event.userId = rawAuthContext?.user?.id;
          event.userWorkspaceId = rawAuthContext?.userWorkspaceId;
          event.workspaceMemberId = rawAuthContext?.workspaceMemberId;
          event.actor = actor;
          event.recordId = recordAfter.id;
          event.properties = { after: recordAfter };

          return event;
        }) ?? [];
      break;
    }
    case DatabaseEventAction.UPDATED:
    case DatabaseEventAction.DELETED:
    case DatabaseEventAction.RESTORED: {
      if (!isDefined(recordsAfter)) {
        throw new Error(
          `recordsAfter is required for ${action.toUpperCase()} action`,
        );
      }

      if (!isDefined(recordsBefore)) {
        throw new Error(
          `recordsBefore is required for ${action.toUpperCase()} action`,
        );
      }

      if (!isNonEmptyArray(recordsAfter)) {
        break;
      }

      events = recordsAfter
        .map((recordAfter) => {
          if (!isNonEmptyArray(recordsBefore)) {
            throw new Error(
              `recordsBefore is required for ${action.toUpperCase()} action`,
            );
          }

          const correspondingRecordBefore = recordsBefore.find(
            (recordBeforeToFind) => recordBeforeToFind.id === recordAfter.id,
          );

          if (!isDefined(correspondingRecordBefore)) {
            throw new TwentyOrmException(
              `Record mismatch detected while computing event data for ${action.toUpperCase()} action`,
              TwentyOrmExceptionCode.ORM_EVENT_DATA_CORRUPTED,
            );
          }

          const diff = objectRecordChangedValues(
            correspondingRecordBefore,
            recordAfter,
            objectMetadataItem,
            flatFieldMetadataMaps,
          ) as Partial<ObjectRecordDiff<T>>;

          const updatedFields = computeUpdatedFieldsFromDiff(
            diff,
            objectMetadataItem,
            flatFieldMetadataMaps,
          );

          if (updatedFields.length === 0) {
            return;
          }

          const eventPayload = {
            userId: rawAuthContext?.user?.id,
            userWorkspaceId: rawAuthContext?.userWorkspaceId,
            workspaceMemberId: rawAuthContext?.workspaceMemberId,
            actor,
            recordId: recordAfter.id,
            properties: {
              before: correspondingRecordBefore,
              after: recordAfter,
              updatedFields,
              diff,
            },
          } satisfies
            | Omit<ObjectRecordUpdateEvent<T>, 'eventId'>
            | Omit<ObjectRecordDeleteEvent<T>, 'eventId'>
            | Omit<ObjectRecordRestoreEvent<T>, 'eventId'>;

          switch (action) {
            case DatabaseEventAction.DELETED:
              return Object.assign(
                new ObjectRecordDeleteEvent<T>(),
                eventPayload,
              );
            case DatabaseEventAction.UPDATED:
              return Object.assign(
                new ObjectRecordUpdateEvent<T>(),
                eventPayload,
              );
            case DatabaseEventAction.RESTORED:
              return Object.assign(
                new ObjectRecordRestoreEvent<T>(),
                eventPayload,
              );
            default:
              return assertUnreachable(action);
          }
        })
        .filter(isDefined);
      break;
    }
    case DatabaseEventAction.DESTROYED: {
      if (!isDefined(recordsBefore)) {
        throw new Error(`recordsBefore is required for "${action}" action`);
      }

      if (!isNonEmptyArray(recordsBefore)) {
        break;
      }

      events = recordsBefore.map((recordBefore) => {
        const event = new ObjectRecordDestroyEvent<T>();

        event.userId = rawAuthContext?.user?.id;
        event.userWorkspaceId = rawAuthContext?.userWorkspaceId;
        event.workspaceMemberId = rawAuthContext?.workspaceMemberId;
        event.actor = actor;
        event.recordId = recordBefore.id;
        event.properties = {
          before: recordBefore,
        };

        return event;
      });
      break;
    }
    case DatabaseEventAction.UPSERTED: {
      if (!isDefined(recordsAfter)) {
        throw new Error(`recordsAfter is required for "${action}" action`);
      }

      if (!isNonEmptyArray(recordsAfter)) {
        break;
      }

      events = recordsAfter.map((recordAfter) => {
        const event = new ObjectRecordUpsertEvent<T>();

        event.userId = rawAuthContext?.user?.id;
        event.userWorkspaceId = rawAuthContext?.userWorkspaceId;
        event.workspaceMemberId = rawAuthContext?.workspaceMemberId;
        event.actor = actor;
        event.recordId = recordAfter.id;

        const correspondingRecordBefore = recordsBefore?.find(
          (recordBeforeToFind) => recordBeforeToFind.id === recordAfter.id,
        );

        const diff = objectRecordChangedValues(
          correspondingRecordBefore ?? {},
          recordAfter,
          objectMetadataItem,
          flatFieldMetadataMaps,
        ) as Partial<ObjectRecordDiff<T>>;

        const updatedFields = computeUpdatedFieldsFromDiff(
          diff,
          objectMetadataItem,
          flatFieldMetadataMaps,
        );

        event.properties = {
          after: recordAfter,
          ...(correspondingRecordBefore && {
            before: correspondingRecordBefore,
          }),
          ...(diff && { diff }),
          ...(updatedFields && { updatedFields }),
        };

        return event;
      });
      break;
    }

    default:
      return;
  }

  if (!events.length) {
    return;
  }

  return {
    objectMetadataNameSingular,
    action,
    events,
    objectMetadata: objectMetadataItem,
    workspaceId,
  };
};
