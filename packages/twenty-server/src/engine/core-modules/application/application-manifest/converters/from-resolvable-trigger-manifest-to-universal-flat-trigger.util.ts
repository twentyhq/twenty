import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import {
  isAppEventTriggerManifestSettings,
  type TriggerType,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';
import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { type ResolvableTriggerManifest } from 'src/engine/core-modules/application/application-manifest/types/resolvable-trigger-manifest.type';
import { assertAppEventIsDeclaredOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/assert-app-event-is-declared-or-throw.util';
import { resolveDatabaseEventTriggerManifestSettingsOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/resolve-database-event-trigger-manifest-settings-or-throw.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

type TriggerManifestReferences = {
  lookup: DatabaseEventTriggerManifestLookup;
  declaredEventUniversalIdentifiers: ReadonlySet<string>;
};

const resolveAppEventSettingsOrThrow = ({
  eventUniversalIdentifier,
  condition,
  subject,
}: {
  eventUniversalIdentifier: string;
  condition: string | undefined;
  subject: string;
}): UniversalTriggerSettings<'APP_EVENT'> => {
  if (!isNonEmptyString(condition)) {
    return { eventUniversalIdentifier };
  }

  const compilation = compileValidationRuleTree({
    expression: condition,
    fields: [],
    variableRootNames: [EXPRESSION_EVENT_VARIABLE_NAME],
  });

  if (!compilation.isValid) {
    throw new ApplicationException(
      `${subject}: condition "${condition}" is invalid: ${compilation.errorMessage}`,
      ApplicationExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`An application event trigger in this application is invalid.`,
      },
    );
  }

  return { eventUniversalIdentifier, conditionTree: compilation.tree };
};

const resolveDefinitionOrThrow = ({
  definition,
  subject,
  lookup,
  declaredEventUniversalIdentifiers,
}: Pick<ResolvableTriggerManifest, 'definition' | 'subject'> &
  TriggerManifestReferences):
  | { type: TriggerType; universalSettings: UniversalTriggerSettings }
  | undefined => {
  if (definition.type === 'CRON') {
    const { pattern, spreadMs } = definition.settings;

    return {
      type: 'CRON',
      universalSettings: { pattern, ...(isDefined(spreadMs) && { spreadMs }) },
    };
  }

  if (definition.type === 'ROUTE') {
    const { path, httpMethods, isAuthRequired, forwardedRequestHeaders } =
      definition.settings;

    return {
      type: 'ROUTE',
      universalSettings: {
        path,
        httpMethods,
        // JavaScript apps may leave it out or pass any truthy flag
        isAuthRequired: Boolean(isAuthRequired),
        ...(isDefined(forwardedRequestHeaders) && { forwardedRequestHeaders }),
      },
    };
  }

  if (isAppEventTriggerManifestSettings(definition.settings)) {
    const { eventUniversalIdentifier, condition } = definition.settings;

    assertAppEventIsDeclaredOrThrow({
      settings: definition.settings,
      declaredEventUniversalIdentifiers,
      subject,
    });

    return {
      type: 'APP_EVENT',
      universalSettings: resolveAppEventSettingsOrThrow({
        eventUniversalIdentifier,
        condition,
        subject,
      }),
    };
  }

  const universalSettings = resolveDatabaseEventTriggerManifestSettingsOrThrow({
    settings: definition.settings,
    lookup,
    subject,
  });

  return isDefined(universalSettings)
    ? { type: 'DATABASE_EVENT', universalSettings }
    : undefined;
};

// Undefined for a legacy event name naming an object or a field this workspace does not have: it never fires
export const fromResolvableTriggerManifestToUniversalFlatTrigger = ({
  triggerManifest: {
    universalIdentifier,
    isActive,
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    targetSettings,
    definition,
    subject,
  },
  applicationUniversalIdentifier,
  now,
  ...references
}: {
  triggerManifest: ResolvableTriggerManifest;
  applicationUniversalIdentifier: string;
  now: string;
} & TriggerManifestReferences): UniversalFlatTrigger | undefined => {
  const resolvedDefinition = resolveDefinitionOrThrow({
    definition,
    subject,
    ...references,
  });

  if (!isDefined(resolvedDefinition)) {
    return undefined;
  }

  return {
    universalIdentifier,
    applicationUniversalIdentifier,
    ...resolvedDefinition,
    isActive: isActive ?? true,
    logicFunctionUniversalIdentifier: logicFunctionUniversalIdentifier ?? null,
    agentUniversalIdentifier: agentUniversalIdentifier ?? null,
    workflowUniversalIdentifier: null,
    ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
    targetSettings: isDefined(agentUniversalIdentifier)
      ? {
          instructions: targetSettings?.instructions ?? null,
          ...(isDefined(targetSettings?.conversation) && {
            conversation: targetSettings.conversation,
          }),
        }
      : null,
    createdAt: now,
    updatedAt: now,
  };
};
