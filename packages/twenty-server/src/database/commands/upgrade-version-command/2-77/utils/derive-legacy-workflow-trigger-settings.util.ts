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
  type StepFilterGroup,
} from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
  isNonEmptyArray,
  isPlainObject,
  isValidUuid,
} from 'twenty-shared/utils';
import {
  convertStepFiltersToExpressionNode,
  type StepFilterConversionEvent,
  type StepFilterConversionFailureReason,
} from 'twenty-shared/workflow';

import { LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS } from 'src/database/commands/upgrade-version-command/2-77/legacy-workflow-webhook-route-trigger-settings.constant';
import { type LegacyTriggerConditionFieldRow } from 'src/database/commands/upgrade-version-command/2-77/utils/build-legacy-trigger-condition-fields.util';
import { computeLegacyWorkflowCronPattern } from 'src/database/commands/upgrade-version-command/2-77/utils/compute-legacy-workflow-cron-pattern.util';
import { isValidLegacyCronTriggerSettings } from 'src/database/commands/upgrade-version-command/2-77/utils/is-valid-legacy-cron-trigger-settings.util';
import { readLegacyStepFilters } from 'src/database/commands/upgrade-version-command/2-77/utils/read-legacy-step-filters.util';

const WILDCARD = '*';

const ACTIONS_WITH_UPDATED_FIELDS: ReadonlySet<string> = new Set([
  WILDCARD,
  'updated',
  'upserted',
]);

export type LegacyWorkflowTriggerType =
  | 'CRON'
  | 'DATABASE_EVENT'
  | 'APP_EVENT'
  | 'ROUTE';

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
        // A version activated on a pod older than the activation check holds its filter as the 2.76 backfill found it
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

// 2.76 matched a relation to one record by its own name (company) as well as by its join column (companyId)
const isLegacyFieldWatchedAs = ({
  fieldRow: { name, type, relationType, relationTargetObjectMetadataId },
  watchedFieldName,
}: {
  fieldRow: Pick<
    LegacyWorkflowTriggerFieldRow,
    'name' | 'type' | 'relationType' | 'relationTargetObjectMetadataId'
  >;
  watchedFieldName: string;
}): boolean => {
  if (
    type !== FieldMetadataType.RELATION &&
    type !== FieldMetadataType.MORPH_RELATION
  ) {
    return watchedFieldName === name;
  }

  return (
    relationType === RelationType.MANY_TO_ONE &&
    isDefined(relationTargetObjectMetadataId) &&
    (watchedFieldName === name ||
      watchedFieldName === computeRelationGqlFieldJoinColumnName({ name }))
  );
};

const convertLegacyRecordEventFilterToConditionTree = ({
  filter,
  action,
  object,
}: {
  filter: unknown;
  action: (typeof TRIGGER_DATABASE_EVENT_ACTIONS)[number] | undefined;
  object: Pick<LegacyWorkflowTriggerObject, 'conditionFields'> | undefined;
}): LegacyConditionTreeConversion => {
  if (!isDefined(action) || !isDefined(object)) {
    return {};
  }

  return convertLegacyFilterToConditionTree({
    filter,
    fields: object.conditionFields,
    event: { kind: 'RECORD_EVENT', action },
  });
};

const readLegacyWatchedFields = ({
  fields,
  actionName,
}: {
  fields: unknown;
  actionName: string | undefined;
}): unknown[] => {
  if (
    !Array.isArray(fields) ||
    !isDefined(actionName) ||
    !ACTIONS_WITH_UPDATED_FIELDS.has(actionName)
  ) {
    return [];
  }

  return fields;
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

  const conversion = convertLegacyRecordEventFilterToConditionTree({
    filter,
    action,
    object,
  });

  if ('skipReason' in conversion) {
    return conversion;
  }

  const isListeningToEveryObject = objectNameSingular === WILDCARD;
  const watchedFields = readLegacyWatchedFields({ fields, actionName });
  const hasWatchedFields = isNonEmptyArray(watchedFields);
  const watchedFieldMetadataIds = [
    ...new Set(
      watchedFields
        .filter(isString)
        .map(
          (watchedFieldName) =>
            object?.fieldRows.find((fieldRow) =>
              isLegacyFieldWatchedAs({ fieldRow, watchedFieldName }),
            )?.id,
        )
        .filter(isDefined),
    ),
  ];

  // A name no field has is dropped while another resolves; alone it matches no update
  if (
    !isNonEmptyString(objectNameSingular) ||
    isNonEmptyArray(extraSegments) ||
    (!isDefined(action) && actionName !== WILDCARD) ||
    (isListeningToEveryObject && hasWatchedFields) ||
    (!isListeningToEveryObject && !isDefined(object)) ||
    (hasWatchedFields && !isNonEmptyArray(watchedFieldMetadataIds))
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
    case 'ROUTE':
      return { settings: LEGACY_WORKFLOW_WEBHOOK_ROUTE_TRIGGER_SETTINGS };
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
