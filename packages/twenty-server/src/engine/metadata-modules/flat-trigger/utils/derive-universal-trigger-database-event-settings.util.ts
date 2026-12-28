import { isBoolean, isNonEmptyString, isUndefined } from '@sniptt/guards';
import {
  type DatabaseEventTriggerSettings,
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerDatabaseEventAction,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { findDatabaseEventTriggerManifestObjectUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-object-universal-identifier.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import { listDatabaseEventTriggerManifestObjectFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-object-fields.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';

const WILDCARD = '*';

const ACTIONS_WITH_UPDATED_FIELDS: ReadonlySet<string> = new Set([
  'updated',
  'upserted',
]);

const isTriggerDatabaseEventAction = (
  action: string,
): action is TriggerDatabaseEventAction =>
  TRIGGER_DATABASE_EVENT_ACTIONS.some(
    (supportedAction) => supportedAction === action,
  );

// Undefined when the trigger entity cannot say the same thing: producing it would fire on events the stored settings exclude
export const deriveUniversalTriggerDatabaseEventSettings = ({
  settings: { eventName, updatedFields, batchMode, condition, conditionTree },
  lookup,
}: {
  // Settings reach here before their owner is validated, so only the stored tree has a known shape
  settings: Partial<
    Record<'eventName' | 'updatedFields' | 'batchMode' | 'condition', unknown>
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
    (action === WILDCARD || ACTIONS_WITH_UPDATED_FIELDS.has(action))
      ? updatedFields
      : [];
  const hasCondition = isDefined(conditionTree) || isNonEmptyString(condition);

  if (
    isListeningToEveryObject &&
    (isNonEmptyArray(watchedFieldNames) || hasCondition)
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
      objectFields.find(
        (field) =>
          computeDatabaseEventWatchedFieldName(field) === watchedFieldName,
      )?.universalIdentifier ?? null,
  );
  const resolvedWatchedFieldMetadataUniversalIdentifiers =
    watchedFieldMetadataUniversalIdentifiers.filter(isDefined);

  const compilation =
    !isDefined(conditionTree) &&
    isNonEmptyString(condition) &&
    isDefined(objectMetadataUniversalIdentifier)
      ? compileValidationRuleTree({
          expression: condition,
          fields: listDatabaseEventTriggerManifestConditionFields({
            lookup,
            objectUniversalIdentifier: objectMetadataUniversalIdentifier,
          }),
        })
      : undefined;
  const derivedConditionTree =
    conditionTree ?? (compilation?.isValid ? compilation.tree : undefined);

  if (
    hasCondition &&
    (!isDefined(derivedConditionTree) ||
      !isDefined(parseStoredExpressionTree({ tree: derivedConditionTree })))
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
    ...(isDefined(derivedConditionTree) && {
      conditionTree: derivedConditionTree,
    }),
  };
};
