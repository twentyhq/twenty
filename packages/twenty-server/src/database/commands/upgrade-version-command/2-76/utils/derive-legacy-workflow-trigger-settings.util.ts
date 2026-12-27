import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerSettings,
} from 'twenty-shared/application';
import {
  type ExpressionNode,
  parseStoredExpressionTree,
} from 'twenty-shared/expression';
import {
  type ExpressionFieldDescriptor,
  FieldMetadataType,
  RelationType,
  type StepFilter,
  type StepFilterGroup,
} from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
  isNonEmptyArray,
  isPlainObject,
  isValidUuid,
} from 'twenty-shared/utils';
// Frozen for this command: the converter must keep reading 2.76 filters as the workflow filter evaluation did
import {
  convertStepFiltersToExpressionNode,
  type StepFilterConversionEvent,
  type StepFilterConversionFailureReason,
} from 'twenty-shared/workflow';

import { type LegacyTriggerConditionFieldRow } from 'src/database/commands/upgrade-version-command/2-76/utils/build-legacy-trigger-condition-fields.util';
import { computeLegacyWorkflowCronPattern } from 'src/database/commands/upgrade-version-command/2-76/utils/compute-legacy-workflow-cron-pattern.util';
import { isValidLegacyCronTriggerSettings } from 'src/database/commands/upgrade-version-command/2-76/utils/is-valid-legacy-cron-trigger-settings.util';

const WILDCARD = '*';

const ACTIONS_WITH_UPDATED_FIELDS: ReadonlySet<string> = new Set([
  WILDCARD,
  'updated',
  'upserted',
]);

export type LegacyWorkflowTriggerType = 'CRON' | 'DATABASE_EVENT' | 'APP_EVENT';

export type LegacyWorkflowTriggerFieldRow = LegacyTriggerConditionFieldRow & {
  id: string;
  isActive: boolean | null;
};

export type LegacyWorkflowTriggerObject = {
  id: string;
  fieldRows: LegacyWorkflowTriggerFieldRow[];
  conditionFields: ExpressionFieldDescriptor[];
};

export type LegacyWorkflowTriggerSkipReason =
  | 'INVALID_CRON_SCHEDULE'
  | 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION'
  | 'UNCONVERTIBLE_FILTER'
  | 'FILTER_CONVERSION_ERROR'
  | 'UNREADABLE_CONDITION_TREE'
  | 'INVALID_CONNECTED_ACCOUNT'
  | 'UNRESOLVED_SETTINGS'
  | 'APPLICATION_MISMATCH';

export type LegacyWorkflowTriggerSettingsDerivation =
  | { settings: TriggerSettings }
  | {
      skipReason: LegacyWorkflowTriggerSkipReason;
      stepFilterFailureReasons?: StepFilterConversionFailureReason[];
    };

type LegacyConditionTreeConversion =
  | { conditionTree?: ExpressionNode }
  | Extract<LegacyWorkflowTriggerSettingsDerivation, { skipReason: string }>;

export const readLegacyStepFilters = (filter: unknown): StepFilter[] =>
  isPlainObject(filter) && Array.isArray(filter.stepFilters)
    ? filter.stepFilters
    : [];

const convertLegacyFilterToConditionTree = ({
  filter,
  fields,
  event,
}: {
  filter: unknown;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
}): LegacyConditionTreeConversion => {
  const stepFilters = readLegacyStepFilters(filter);

  if (!isNonEmptyArray(stepFilters)) {
    return {};
  }

  const stepFilterGroups: StepFilterGroup[] | undefined =
    isPlainObject(filter) && Array.isArray(filter.stepFilterGroups)
      ? filter.stepFilterGroups
      : undefined;
  const conversion = (() => {
    try {
      return convertStepFiltersToExpressionNode({
        stepFilters,
        stepFilterGroups,
        fields,
        event,
        mode: 'AS_WORKFLOW_FILTERS_READ',
      });
    } catch {
      return undefined;
    }
  })();

  if (!isDefined(conversion)) {
    return { skipReason: 'FILTER_CONVERSION_ERROR' };
  }

  if (!conversion.isConverted) {
    return {
      skipReason: 'UNCONVERTIBLE_FILTER',
      stepFilterFailureReasons: conversion.failures.map(({ reason }) => reason),
    };
  }

  if (
    isDefined(conversion.node) &&
    !isDefined(parseStoredExpressionTree({ tree: conversion.node }))
  ) {
    return { skipReason: 'UNREADABLE_CONDITION_TREE' };
  }

  return { conditionTree: conversion.node };
};

// Update events list a relation to one record by its join column
const computeLegacyWatchedFieldName = ({
  name,
  type,
  relationType,
  relationTargetObjectMetadataId,
}: LegacyWorkflowTriggerFieldRow): string | undefined => {
  if (
    type !== FieldMetadataType.RELATION &&
    type !== FieldMetadataType.MORPH_RELATION
  ) {
    return name;
  }

  if (
    relationType !== RelationType.MANY_TO_ONE ||
    !isDefined(relationTargetObjectMetadataId)
  ) {
    return undefined;
  }

  return computeRelationGqlFieldJoinColumnName({ name });
};

const deriveLegacyDatabaseEventSettings = ({
  settings: { eventName, fields, filter },
  findObject,
}: {
  settings: Record<string, unknown>;
  findObject: (
    objectNameSingular: string,
  ) => LegacyWorkflowTriggerObject | undefined;
}): LegacyWorkflowTriggerSettingsDerivation => {
  const [objectNameSingular, actionName, ...extraSegments] = isNonEmptyString(
    eventName,
  )
    ? eventName.split('.')
    : [];
  const action = TRIGGER_DATABASE_EVENT_ACTIONS.find(
    (supportedAction) => supportedAction === actionName,
  );
  const object = isDefined(objectNameSingular)
    ? findObject(objectNameSingular)
    : undefined;
  const hasFilter = isNonEmptyArray(readLegacyStepFilters(filter));

  if (hasFilter && (!isDefined(action) || !isDefined(object))) {
    return { skipReason: 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION' };
  }

  const conversion: LegacyConditionTreeConversion =
    isDefined(action) && isDefined(object)
      ? convertLegacyFilterToConditionTree({
          filter,
          fields: object.conditionFields,
          event: { kind: 'RECORD_EVENT', action },
        })
      : {};

  if ('skipReason' in conversion) {
    return conversion;
  }

  const isListeningToEveryObject = objectNameSingular === WILDCARD;
  const watchedFieldNames: unknown[] =
    Array.isArray(fields) &&
    isDefined(actionName) &&
    ACTIONS_WITH_UPDATED_FIELDS.has(actionName)
      ? fields
      : [];
  const watchedFieldMetadataIds = watchedFieldNames
    .map(
      (watchedFieldName) =>
        object?.fieldRows.find(
          (fieldRow) =>
            computeLegacyWatchedFieldName(fieldRow) === watchedFieldName,
        )?.id,
    )
    .filter(isDefined);

  // A name no field has is dropped while another resolves; alone it matches no update
  if (
    !isNonEmptyString(objectNameSingular) ||
    isNonEmptyArray(extraSegments) ||
    (!isDefined(action) && actionName !== WILDCARD) ||
    (isListeningToEveryObject && isNonEmptyArray(watchedFieldNames)) ||
    (!isListeningToEveryObject && !isDefined(object)) ||
    (isNonEmptyArray(watchedFieldNames) &&
      !isNonEmptyArray(watchedFieldMetadataIds))
  ) {
    return { skipReason: 'UNRESOLVED_SETTINGS' };
  }

  return {
    settings: {
      ...(isDefined(object) && { objectMetadataId: object.id }),
      ...(isDefined(action) && { action }),
      ...(isNonEmptyArray(watchedFieldMetadataIds) && {
        watchedFieldMetadataIds,
      }),
      ...(isDefined(conversion.conditionTree) && {
        conditionTree: conversion.conditionTree,
      }),
    },
  };
};

export const deriveLegacyWorkflowTriggerSettings = ({
  type,
  settings,
  findObject,
  isExistingEvent,
}: {
  type: LegacyWorkflowTriggerType;
  settings: Record<string, unknown>;
  findObject: (
    objectNameSingular: string,
  ) => LegacyWorkflowTriggerObject | undefined;
  isExistingEvent: (eventUniversalIdentifier: string) => boolean;
}): LegacyWorkflowTriggerSettingsDerivation => {
  switch (type) {
    case 'CRON': {
      const pattern = computeLegacyWorkflowCronPattern(settings);

      if (
        !isDefined(pattern) ||
        !isValidLegacyCronTriggerSettings({ pattern, spreadMs: undefined })
      ) {
        return { skipReason: 'INVALID_CRON_SCHEDULE' };
      }

      return { settings: { pattern } };
    }
    case 'DATABASE_EVENT':
      return deriveLegacyDatabaseEventSettings({ settings, findObject });
    case 'APP_EVENT': {
      const { eventUniversalIdentifier, connectedAccountId, filter } = settings;

      if (
        isDefined(connectedAccountId) &&
        !(isString(connectedAccountId) && isValidUuid(connectedAccountId))
      ) {
        return { skipReason: 'INVALID_CONNECTED_ACCOUNT' };
      }

      const conversion = convertLegacyFilterToConditionTree({
        filter,
        fields: [],
        event: { kind: 'APP_EVENT' },
      });

      if ('skipReason' in conversion) {
        return conversion;
      }

      if (
        !isString(eventUniversalIdentifier) ||
        !isExistingEvent(eventUniversalIdentifier)
      ) {
        return { skipReason: 'UNRESOLVED_SETTINGS' };
      }

      return {
        settings: {
          eventUniversalIdentifier,
          ...(isDefined(connectedAccountId) && { connectedAccountId }),
          ...(isDefined(conversion.conditionTree) && {
            conditionTree: conversion.conditionTree,
          }),
        },
      };
    }
  }
};
