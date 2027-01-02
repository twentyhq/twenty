import { isBoolean, isNonEmptyString, isUndefined } from '@sniptt/guards';
import {
  type DatabaseEventTriggerSettings,
  TRIGGER_DATABASE_EVENT_ACTIONS,
  TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS,
  type TriggerDatabaseEventAction,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { findDatabaseEventTriggerManifestObjectUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-object-universal-identifier.util';
import { isDatabaseEventFieldWatchedAs } from 'src/engine/core-modules/application/application-manifest/utils/is-database-event-field-watched-as.util';
import { listDatabaseEventTriggerManifestObjectFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-object-fields.util';

const WILDCARD = '*';

const isTriggerDatabaseEventAction = (
  action: string,
): action is TriggerDatabaseEventAction =>
  TRIGGER_DATABASE_EVENT_ACTIONS.some(
    (supportedAction) => supportedAction === action,
  );

// Undefined when the trigger entity cannot say the same thing: producing it would fire on events the stored settings exclude
export const deriveUniversalTriggerDatabaseEventSettings = ({
  settings: { eventName, updatedFields, batchMode, conditionTree },
  lookup,
}: {
  // Settings reach here before their owner is validated, so only the stored tree has a known shape
  settings: Partial<
    Record<'eventName' | 'updatedFields' | 'batchMode', unknown>
  > &
    Pick<DatabaseEventTriggerSettings, 'conditionTree'>;
  lookup: DatabaseEventTriggerManifestLookup;
}): UniversalTriggerSettings<'DATABASE_EVENT'> | undefined => {
  if (!isNonEmptyString(eventName)) {
    return undefined;
  }

  const [objectNameSingular, action, ...extraSegments] = eventName.split('.');

  if (
    !isNonEmptyString(objectNameSingular) ||
    !isDefined(action) ||
    isNonEmptyArray(extraSegments) ||
    (action !== WILDCARD && !isTriggerDatabaseEventAction(action))
  ) {
    return undefined;
  }

  const isListeningToEveryObject = objectNameSingular === WILDCARD;
  const objectMetadataUniversalIdentifier = isListeningToEveryObject
    ? undefined
    : (findDatabaseEventTriggerManifestObjectUniversalIdentifier({
        lookup,
        objectNameSingular,
      }) ?? null);

  // Updated fields are only read on updates, so they say nothing on another action
  const watchedFieldNames =
    Array.isArray(updatedFields) &&
    (action === WILDCARD ||
      TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS.includes(action))
      ? updatedFields
      : [];

  if (
    isListeningToEveryObject &&
    (isNonEmptyArray(watchedFieldNames) || isDefined(conditionTree))
  ) {
    return undefined;
  }

  const objectFields = isDefined(objectMetadataUniversalIdentifier)
    ? listDatabaseEventTriggerManifestObjectFields({
        lookup,
        objectUniversalIdentifier: objectMetadataUniversalIdentifier,
        shouldIncludeInactiveFields: true,
      })
    : [];
  const watchedFieldMetadataUniversalIdentifiers = watchedFieldNames.map(
    (watchedFieldName) =>
      objectFields.find((field) =>
        isDatabaseEventFieldWatchedAs({ field, watchedFieldName }),
      )?.universalIdentifier ?? null,
  );
  const resolvedWatchedFieldMetadataUniversalIdentifiers = [
    ...new Set(watchedFieldMetadataUniversalIdentifiers.filter(isDefined)),
  ];

  if (
    isDefined(conditionTree) &&
    !isDefined(parseStoredExpressionTree({ tree: conditionTree }))
  ) {
    return undefined;
  }

  return {
    ...(!isUndefined(objectMetadataUniversalIdentifier) && {
      objectMetadataUniversalIdentifier,
    }),
    ...(action !== WILDCARD && { action }),
    // No update carries a name no field has, so it is dropped while another field resolves
    ...(isNonEmptyArray(watchedFieldMetadataUniversalIdentifiers) && {
      watchedFieldMetadataUniversalIdentifiers: isNonEmptyArray(
        resolvedWatchedFieldMetadataUniversalIdentifiers,
      )
        ? resolvedWatchedFieldMetadataUniversalIdentifiers
        : watchedFieldMetadataUniversalIdentifiers,
    }),
    ...(isBoolean(batchMode) && { batchMode }),
    ...(isDefined(conditionTree) && { conditionTree }),
  };
};
