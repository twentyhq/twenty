import { isNonEmptyString } from '@sniptt/guards';
import {
  getWorkflowTriggerUniversalIdentifier,
  TRIGGER_DATABASE_EVENT_ACTIONS,
} from 'twenty-shared/application';
import {
  type ExpressionNode,
  parseStoredExpressionTree,
} from 'twenty-shared/expression';
import {
  type ExpressionFieldDescriptor,
  HTTPMethod,
} from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  isPlainObject,
  isValidUuid,
} from 'twenty-shared/utils';
import {
  convertStepFiltersToExpressionNode,
  type StepFilterConversionEvent,
} from 'twenty-shared/workflow';

import { findDatabaseEventTriggerManifestObjectUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-database-event-trigger-manifest-object-universal-identifier.util';
import { listDatabaseEventTriggerManifestConditionFields } from 'src/engine/core-modules/application/application-manifest/utils/list-database-event-trigger-manifest-condition-fields.util';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import {
  type WorkflowAutomatedTrigger,
  type WorkflowTriggerDerivation,
  type WorkflowTriggerDerivationFailure,
  type WorkflowTriggerRowSettingsDerivation,
} from 'src/engine/metadata-modules/flat-trigger/types/workflow-trigger-derivation.type';
import { isWorkflowAutomatedTrigger } from 'src/engine/metadata-modules/flat-trigger/utils/is-workflow-automated-trigger.util';
import { deriveUniversalTriggerDatabaseEventSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-database-event-settings.util';
import { isTriggerDatabaseEventSettingsResolved } from 'src/engine/metadata-modules/flat-trigger/utils/is-trigger-database-event-settings-resolved.util';
import { validateFlatTriggerCronSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-flat-trigger-cron-settings.util';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';
import { type UniversalFlatWorkflow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow.type';
import {
  type DatabaseEventTriggerSettings,
  type TriggerFilterSettings,
} from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import {
  type WorkflowAppEventTrigger,
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { computeCronPatternFromSchedule } from 'src/modules/workflow/workflow-trigger/utils/compute-cron-pattern-from-schedule';

type ConditionTreeConversion =
  | { conditionTree?: ExpressionNode }
  | { failure: WorkflowTriggerDerivationFailure };

const UNRESOLVED_SETTINGS: WorkflowTriggerRowSettingsDerivation = {
  failure: { reason: 'UNRESOLVED_SETTINGS' },
};

const NOTHING_TO_DERIVE: WorkflowTriggerDerivation = {
  universalFlatTriggers: [],
};

// The converter throws on what a stored filter is not expected to hold
const convertStepFilters = ({
  filter,
  fields,
  event,
}: {
  filter: TriggerFilterSettings;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
}) => {
  try {
    return convertStepFiltersToExpressionNode({
      stepFilters: filter.stepFilters,
      stepFilterGroups: filter.stepFilterGroups,
      fields,
      event,
    });
  } catch {
    return undefined;
  }
};

const convertFilterToConditionTree = ({
  filter,
  fields,
  event,
}: {
  filter: TriggerFilterSettings | undefined;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
}): ConditionTreeConversion => {
  if (!isDefined(filter) || !isNonEmptyArray(filter.stepFilters)) {
    return {};
  }

  const conversion = convertStepFilters({ filter, fields, event });

  if (!isDefined(conversion)) {
    return { failure: { reason: 'FILTER_CONVERSION_ERROR' } };
  }

  if (!conversion.isConverted) {
    return {
      failure: {
        reason: 'UNCONVERTIBLE_FILTER',
        stepFilterFailures: conversion.failures,
      },
    };
  }

  if (
    isDefined(conversion.node) &&
    !isDefined(parseStoredExpressionTree({ tree: conversion.node }))
  ) {
    return { failure: { reason: 'UNREADABLE_CONDITION_TREE' } };
  }

  return { conditionTree: conversion.node };
};

const deriveCronTriggerSettings = (
  trigger: WorkflowCronTrigger,
): WorkflowTriggerRowSettingsDerivation => {
  try {
    const universalSettings = {
      pattern: computeCronPatternFromSchedule(trigger),
    };

    return validateFlatTriggerCronSettings({ universalSettings }).length === 0
      ? { type: 'CRON', universalSettings }
      : UNRESOLVED_SETTINGS;
    // A stored schedule may miss what its type reads, which throws before the pattern is checked
  } catch {
    return { failure: { reason: 'INVALID_CRON_SCHEDULE' } };
  }
};

const deriveDatabaseEventTriggerSettings = ({
  settings,
  lookup,
}: {
  settings: DatabaseEventTriggerSettings;
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerRowSettingsDerivation => {
  const { eventName, filter, fields } = settings;
  const [objectNameSingular, actionName] = isNonEmptyString(eventName)
    ? eventName.split('.')
    : [];
  const action = TRIGGER_DATABASE_EVENT_ACTIONS.find(
    (supportedAction) => supportedAction === actionName,
  );
  const objectUniversalIdentifier =
    findDatabaseEventTriggerManifestObjectUniversalIdentifier({
      lookup,
      objectNameSingular: objectNameSingular ?? '',
    });
  const isListeningToOneObjectAndAction =
    isDefined(action) && isDefined(objectUniversalIdentifier);

  // A filter reads the record as one action leaves it, so a wildcard has no single reading of it
  if (
    !isListeningToOneObjectAndAction &&
    isNonEmptyArray(filter?.stepFilters)
  ) {
    return { failure: { reason: 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION' } };
  }

  const conversion = isListeningToOneObjectAndAction
    ? convertFilterToConditionTree({
        filter,
        fields: listDatabaseEventTriggerManifestConditionFields({
          lookup,
          objectUniversalIdentifier,
        }),
        event: { kind: 'RECORD_EVENT', action },
      })
    : {};

  if ('failure' in conversion) {
    return conversion;
  }

  const universalSettings = deriveUniversalTriggerDatabaseEventSettings({
    settings: {
      eventName,
      updatedFields: fields,
      conditionTree: conversion.conditionTree,
    },
    lookup,
  });

  return isDefined(universalSettings) &&
    isTriggerDatabaseEventSettingsResolved(universalSettings)
    ? { type: 'DATABASE_EVENT', universalSettings }
    : UNRESOLVED_SETTINGS;
};

const deriveAppEventTriggerSettings = ({
  settings: { eventUniversalIdentifier, connectedAccountId, filter },
  lookup,
}: {
  settings: WorkflowAppEventTrigger['settings'];
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerRowSettingsDerivation => {
  if (isDefined(connectedAccountId) && !isValidUuid(connectedAccountId)) {
    return { failure: { reason: 'INVALID_CONNECTED_ACCOUNT' } };
  }

  const conversion = convertFilterToConditionTree({
    filter,
    fields: [],
    event: { kind: 'APP_EVENT' },
  });

  if ('failure' in conversion) {
    return conversion;
  }

  const { conditionTree } = conversion;
  const isEventDefined = lookup.eventMaps.some(({ byUniversalIdentifier }) =>
    isDefined(byUniversalIdentifier[eventUniversalIdentifier]),
  );

  return isEventDefined
    ? {
        type: 'APP_EVENT',
        universalSettings: {
          eventUniversalIdentifier,
          ...(isDefined(connectedAccountId) && { connectedAccountId }),
          ...(isDefined(conditionTree) && { conditionTree }),
        },
      }
    : UNRESOLVED_SETTINGS;
};

export const deriveWorkflowTriggerRowSettings = ({
  trigger,
  lookup,
}: {
  trigger: WorkflowAutomatedTrigger;
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerRowSettingsDerivation => {
  // Stored triggers are not checked against their type when read
  if (!isPlainObject(trigger.settings)) {
    return UNRESOLVED_SETTINGS;
  }

  switch (trigger.type) {
    case WorkflowTriggerType.CRON:
      return deriveCronTriggerSettings(trigger);
    case WorkflowTriggerType.DATABASE_EVENT:
      return deriveDatabaseEventTriggerSettings({
        settings: trigger.settings,
        lookup,
      });
    case WorkflowTriggerType.APP_EVENT:
      return deriveAppEventTriggerSettings({
        settings: trigger.settings,
        lookup,
      });
  }
};

// A webhook is called at the address of its workflow, which serves both methods to anyone, whatever the trigger states
const WORKFLOW_WEBHOOK_ROW_SETTINGS = {
  type: 'ROUTE',
  universalSettings: {
    httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
    isAuthRequired: false,
  },
} satisfies WorkflowTriggerRowSettingsDerivation;

export const deriveUniversalFlatTriggersFromWorkflowVersion = ({
  universalFlatWorkflow: {
    universalIdentifier: workflowUniversalIdentifier,
    applicationUniversalIdentifier,
  },
  universalFlatWorkflowVersion: {
    applicationUniversalIdentifier:
      workflowVersionApplicationUniversalIdentifier,
    status,
    triggers,
    createdAt,
    updatedAt,
  },
  lookup,
}: {
  universalFlatWorkflow: Pick<
    UniversalFlatWorkflow,
    'universalIdentifier' | 'applicationUniversalIdentifier'
  >;
  universalFlatWorkflowVersion: Pick<
    UniversalFlatWorkflowVersion,
    | 'applicationUniversalIdentifier'
    | 'status'
    | 'triggers'
    | 'createdAt'
    | 'updatedAt'
  >;
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerDerivation => {
  const trigger = triggers?.[0];

  if (status !== WorkflowVersionStatus.ACTIVE || !isDefined(trigger)) {
    return NOTHING_TO_DERIVE;
  }

  if (
    trigger.type !== WorkflowTriggerType.WEBHOOK &&
    !isWorkflowAutomatedTrigger(trigger)
  ) {
    return NOTHING_TO_DERIVE;
  }

  // A trigger runs as the application of its target, which a version owned by another one would not run as
  if (
    workflowVersionApplicationUniversalIdentifier !==
    applicationUniversalIdentifier
  ) {
    return {
      universalFlatTriggers: [],
      failure: { reason: 'APPLICATION_MISMATCH' },
    };
  }

  const rowSettings =
    trigger.type === WorkflowTriggerType.WEBHOOK
      ? WORKFLOW_WEBHOOK_ROW_SETTINGS
      : deriveWorkflowTriggerRowSettings({ trigger, lookup });

  if ('failure' in rowSettings) {
    return { universalFlatTriggers: [], failure: rowSettings.failure };
  }

  return {
    universalFlatTriggers: [
      {
        universalIdentifier: getWorkflowTriggerUniversalIdentifier({
          applicationUniversalIdentifier,
          workflowUniversalIdentifier,
          triggerType: rowSettings.type,
        }),
        applicationUniversalIdentifier,
        type: rowSettings.type,
        universalSettings: rowSettings.universalSettings,
        isActive: true,
        logicFunctionUniversalIdentifier: null,
        agentUniversalIdentifier: null,
        workflowUniversalIdentifier,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: null,
        createdAt,
        updatedAt,
      },
    ],
  };
};
