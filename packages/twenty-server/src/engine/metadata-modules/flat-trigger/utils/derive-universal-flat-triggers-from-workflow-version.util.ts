import { isNonEmptyString } from '@sniptt/guards';
import {
  getWorkflowTriggerUniversalIdentifier,
  TRIGGER_DATABASE_EVENT_ACTIONS,
  type TriggerAppEventSettings,
  type TriggerRouteSettings,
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
import {
  deriveUniversalTriggerSettings,
  type LegacyTriggerSettings,
} from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-trigger-settings.util';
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
  type WorkflowWebhookTrigger,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { computeCronPatternFromSchedule } from 'src/modules/workflow/workflow-trigger/utils/compute-cron-pattern-from-schedule';

type ConditionTreeConversion =
  | { conditionTree?: ExpressionNode }
  | { failure: WorkflowTriggerDerivationFailure };

type AutomatedTriggerSettingsDerivation =
  | {
      legacyTrigger: LegacyTriggerSettings;
      appEventSettings?: Pick<
        TriggerAppEventSettings,
        'connectedAccountId' | 'conditionTree'
      >;
    }
  | { failure: WorkflowTriggerDerivationFailure };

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
): AutomatedTriggerSettingsDerivation => {
  try {
    return {
      legacyTrigger: {
        type: 'CRON',
        settings: { pattern: computeCronPatternFromSchedule(trigger) },
      },
    };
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
}): AutomatedTriggerSettingsDerivation => {
  const { eventName, filter } = settings;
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
  const hasFilter = isDefined(filter) && isNonEmptyArray(filter.stepFilters);
  const legacyTrigger: LegacyTriggerSettings = {
    type: 'DATABASE_EVENT',
    settings: {
      eventName,
      ...('fields' in settings && { updatedFields: settings.fields }),
    },
  };

  // A filter reads the record as one action leaves it, so a wildcard has no single reading of it
  if (
    hasFilter &&
    (!isDefined(action) || !isDefined(objectUniversalIdentifier))
  ) {
    return { failure: { reason: 'FILTER_WITHOUT_ONE_OBJECT_AND_ACTION' } };
  }

  if (!isDefined(action) || !isDefined(objectUniversalIdentifier)) {
    return { legacyTrigger };
  }

  const conversion = convertFilterToConditionTree({
    filter,
    fields: listDatabaseEventTriggerManifestConditionFields({
      lookup,
      objectUniversalIdentifier,
    }),
    event: { kind: 'RECORD_EVENT', action },
  });

  if ('failure' in conversion) {
    return conversion;
  }

  return {
    legacyTrigger: {
      type: 'DATABASE_EVENT',
      settings: {
        ...legacyTrigger.settings,
        ...(isDefined(conversion.conditionTree) && {
          conditionTree: conversion.conditionTree,
        }),
      },
    },
  };
};

const deriveAppEventTriggerSettings = ({
  eventUniversalIdentifier,
  connectedAccountId,
  filter,
}: WorkflowAppEventTrigger['settings']): AutomatedTriggerSettingsDerivation => {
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

  return {
    legacyTrigger: {
      type: 'APP_EVENT',
      settings: { eventUniversalIdentifier },
    },
    appEventSettings: {
      ...(isDefined(connectedAccountId) && { connectedAccountId }),
      ...(isDefined(conversion.conditionTree) && {
        conditionTree: conversion.conditionTree,
      }),
    },
  };
};

const deriveAutomatedTriggerSettings = ({
  trigger,
  lookup,
}: {
  trigger: WorkflowAutomatedTrigger;
  lookup: FlatTriggerDerivationLookup;
}): AutomatedTriggerSettingsDerivation => {
  // Stored triggers are not checked against their type when read
  if (!isPlainObject(trigger.settings)) {
    return { failure: { reason: 'UNRESOLVED_SETTINGS' } };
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
      return deriveAppEventTriggerSettings(trigger.settings);
  }
};

export const deriveWorkflowTriggerRowSettings = ({
  trigger,
  applicationUniversalIdentifier,
  lookup,
}: {
  trigger: WorkflowAutomatedTrigger;
  applicationUniversalIdentifier: string;
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerRowSettingsDerivation => {
  const derivedSettings = deriveAutomatedTriggerSettings({ trigger, lookup });

  if ('failure' in derivedSettings) {
    return derivedSettings;
  }

  const { legacyTrigger, appEventSettings } = derivedSettings;
  const universalSettings = deriveUniversalTriggerSettings({
    legacyTrigger,
    applicationUniversalIdentifier,
    canListenToOtherApplications: true,
    lookup,
  });

  if (!isDefined(universalSettings)) {
    return { failure: { reason: 'UNRESOLVED_SETTINGS' } };
  }

  return {
    type: legacyTrigger.type,
    universalSettings: { ...universalSettings, ...appEventSettings },
  };
};

// A webhook is called at the address of its workflow, which serves both methods to anyone, whatever the trigger states
const WORKFLOW_WEBHOOK_ROUTE_SETTINGS: TriggerRouteSettings = {
  httpMethods: [HTTPMethod.GET, HTTPMethod.POST],
  isAuthRequired: false,
};

const deriveWorkflowVersionTriggerRowSettings = ({
  trigger,
  applicationUniversalIdentifier,
  lookup,
}: {
  trigger: WorkflowAutomatedTrigger | WorkflowWebhookTrigger;
  applicationUniversalIdentifier: string;
  lookup: FlatTriggerDerivationLookup;
}): WorkflowTriggerRowSettingsDerivation => {
  if (trigger.type === WorkflowTriggerType.WEBHOOK) {
    return {
      type: 'ROUTE',
      universalSettings: WORKFLOW_WEBHOOK_ROUTE_SETTINGS,
    };
  }

  return deriveWorkflowTriggerRowSettings({
    trigger,
    applicationUniversalIdentifier,
    lookup,
  });
};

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

  const rowSettings = deriveWorkflowVersionTriggerRowSettings({
    trigger,
    applicationUniversalIdentifier,
    lookup,
  });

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
