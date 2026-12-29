import { msg, t } from '@lingui/core/macro';
import { isBoolean, isNull, isUndefined } from '@sniptt/guards';
import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { isDefined } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { toDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/to-database-event-trigger-manifest-field.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

type DatabaseEventSettingsValidationError =
  FlatEntityValidationError<TriggerExceptionCode>;

const ACTIONS_WITH_UPDATED_FIELDS: ReadonlySet<string> = new Set([
  'updated',
  'upserted',
]);

const validateWatchedFields = ({
  watchedFieldMetadataUniversalIdentifiers,
  objectMetadataUniversalIdentifier,
  action,
  flatFieldMetadataMaps,
}: Pick<
  UniversalTriggerSettings<'DATABASE_EVENT'>,
  | 'watchedFieldMetadataUniversalIdentifiers'
  | 'objectMetadataUniversalIdentifier'
  | 'action'
> & {
  flatFieldMetadataMaps: MetadataUniversalFlatEntityMaps<'fieldMetadata'>;
}): DatabaseEventSettingsValidationError[] => {
  if (!isDefined(watchedFieldMetadataUniversalIdentifiers)) {
    return [];
  }

  if (!Array.isArray(watchedFieldMetadataUniversalIdentifiers)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`Watched fields of a database event trigger must be a list of fields`,
        userFriendlyMessage: msg`Watched fields of a trigger must be a list of fields`,
      },
    ];
  }

  const errors: DatabaseEventSettingsValidationError[] = [];

  // Every action (absent) includes updates, so it may watch fields too
  if (isDefined(action) && !ACTIONS_WITH_UPDATED_FIELDS.has(action)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Watched fields only apply to "updated" and "upserted" database event triggers`,
      userFriendlyMessage: msg`Watched fields only apply to triggers on updated or upserted records`,
    });
  }

  for (const fieldMetadataUniversalIdentifier of watchedFieldMetadataUniversalIdentifiers) {
    const flatFieldMetadata = isDefined(fieldMetadataUniversalIdentifier)
      ? findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatFieldMetadataMaps,
          universalIdentifier: fieldMetadataUniversalIdentifier,
        })
      : undefined;

    if (
      !isDefined(flatFieldMetadata) ||
      !isDefined(objectMetadataUniversalIdentifier) ||
      flatFieldMetadata.objectMetadataUniversalIdentifier !==
        objectMetadataUniversalIdentifier
    ) {
      const watchedField = String(fieldMetadataUniversalIdentifier);

      errors.push({
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`Watched field "${watchedField}" is not on the trigger's object`,
        userFriendlyMessage: msg`A watched field is not on the object of its trigger`,
        value: fieldMetadataUniversalIdentifier,
      });

      continue;
    }

    if (
      !isDefined(
        computeDatabaseEventWatchedFieldName(
          toDatabaseEventTriggerManifestField(flatFieldMetadata),
        ),
      )
    ) {
      const fieldName = flatFieldMetadata.name;

      errors.push({
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`Field "${fieldName}" cannot be watched: only a relation to a single record, or one target of a morph relation, changes on update`,
        userFriendlyMessage: msg`Field "${fieldName}" cannot be watched by a trigger`,
        value: fieldMetadataUniversalIdentifier,
      });
    }
  }

  return errors;
};

const validateConditionTree = ({
  conditionTree,
  objectMetadataUniversalIdentifier,
}: Pick<
  UniversalTriggerSettings<'DATABASE_EVENT'>,
  'conditionTree' | 'objectMetadataUniversalIdentifier'
>): DatabaseEventSettingsValidationError[] => {
  if (!isDefined(conditionTree)) {
    return [];
  }

  if (!isDefined(objectMetadataUniversalIdentifier)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`A condition needs a database event trigger on one known object`,
        userFriendlyMessage: msg`A condition needs a trigger on one object`,
      },
    ];
  }

  if (isDefined(parseStoredExpressionTree({ tree: conditionTree }))) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`The condition of a database event trigger is not a valid expression tree`,
      userFriendlyMessage: msg`The condition of a trigger is invalid`,
    },
  ];
};

export const validateFlatTriggerDatabaseEventSettings = ({
  universalSettings: {
    objectMetadataUniversalIdentifier,
    action,
    watchedFieldMetadataUniversalIdentifiers,
    batchMode,
    conditionTree,
  },
  shouldListenToOneObjectAndAction,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  universalSettings: UniversalTriggerSettings<'DATABASE_EVENT'>;
  // Agents and conversations only react to a concrete object and action: wildcards would start a paid run on every write
  shouldListenToOneObjectAndAction: boolean;
  flatObjectMetadataMaps: MetadataUniversalFlatEntityMaps<'objectMetadata'>;
  flatFieldMetadataMaps: MetadataUniversalFlatEntityMaps<'fieldMetadata'>;
}): DatabaseEventSettingsValidationError[] => {
  const errors: DatabaseEventSettingsValidationError[] = [];

  // null is an unresolved reference; only an absent object listens to every object
  if (
    !isUndefined(objectMetadataUniversalIdentifier) &&
    (isNull(objectMetadataUniversalIdentifier) ||
      !isDefined(
        findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatObjectMetadataMaps,
          universalIdentifier: objectMetadataUniversalIdentifier,
        }),
      ))
  ) {
    const objectReference = String(objectMetadataUniversalIdentifier);

    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Database event trigger references object "${objectReference}", which was not found`,
      userFriendlyMessage: msg`A trigger references an object that does not exist`,
      value: objectMetadataUniversalIdentifier,
    });
  }

  if (
    !isUndefined(action) &&
    !TRIGGER_DATABASE_EVENT_ACTIONS.some(
      (supportedAction) => supportedAction === action,
    )
  ) {
    const supportedActions = TRIGGER_DATABASE_EVENT_ACTIONS.join(', ');

    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Database event trigger action must be one of: ${supportedActions}`,
      userFriendlyMessage: msg`Database event trigger action must be one of: ${supportedActions}`,
      value: action,
    });
  }

  if (
    shouldListenToOneObjectAndAction &&
    (!isDefined(objectMetadataUniversalIdentifier) || !isDefined(action))
  ) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`A database event trigger that starts an agent or posts into a conversation needs one object and one action`,
      userFriendlyMessage: msg`A trigger that starts an agent or posts into a conversation needs one object and one action`,
    });
  }

  errors.push(
    ...validateWatchedFields({
      watchedFieldMetadataUniversalIdentifiers,
      objectMetadataUniversalIdentifier,
      action,
      flatFieldMetadataMaps,
    }),
  );

  if (isDefined(batchMode) && !isBoolean(batchMode)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Batch mode of a database event trigger must be true or false`,
      userFriendlyMessage: msg`Batch mode of a trigger must be true or false`,
    });
  }

  errors.push(
    ...validateConditionTree({
      conditionTree,
      objectMetadataUniversalIdentifier,
    }),
  );

  return errors;
};
