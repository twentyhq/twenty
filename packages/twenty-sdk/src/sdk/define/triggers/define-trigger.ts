import { isBoolean, isNonEmptyString, isString } from '@sniptt/guards';
import {
  AGENT_TRIGGER_LIMITS,
  type CronTriggerSettings,
  isAppEventTriggerManifestSettings,
  isValidCronPattern,
  type RouteTriggerManifestSettings,
  type TriggerManifest,
} from 'twenty-shared/application';
import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
  isValidCronTriggerSpreadMs,
} from 'twenty-shared/logic-function';
import { HTTPMethod } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';
import { validate as uuidValidate } from 'uuid';

import { type DefineEntity } from '@/sdk/define/common/types/define-entity.type';
import { type LooseEnumValues } from '@/sdk/define/common/types/loose-enum-values.type';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { getAppEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-app-event-trigger-settings-errors';
import { getRecordEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-record-event-trigger-settings-errors';

const HTTP_METHODS = Object.values(HTTPMethod);

const TRIGGER_MANIFEST_TYPES: TriggerManifest['type'][] = [
  'CRON',
  'EVENT',
  'ROUTE',
];

const getCronSettingsErrors = ({
  pattern,
  spreadMs,
}: CronTriggerSettings): string[] => [
  ...(isNonEmptyString(pattern) && isValidCronPattern(pattern)
    ? []
    : [`Trigger pattern '${pattern}' is not a valid cron pattern`]),
  ...(isDefined(spreadMs) && !isValidCronTriggerSpreadMs(spreadMs)
    ? [
        `Trigger spreadMs must be an integer between ${CRON_TRIGGER_MIN_SPREAD_MS} and ${CRON_TRIGGER_MAX_SPREAD_MS}`,
      ]
    : []),
];

const getRouteSettingsErrors = ({
  path,
  httpMethods,
  isAuthRequired,
  forwardedRequestHeaders,
}: LooseEnumValues<RouteTriggerManifestSettings>): string[] => {
  const errors: string[] = [];

  if (!isString(path) || !path.startsWith('/')) {
    errors.push("Trigger path must start with '/'");
  }

  if (
    !isNonEmptyArray(httpMethods) ||
    !httpMethods.every((httpMethod) =>
      HTTP_METHODS.some((knownHttpMethod) => knownHttpMethod === httpMethod),
    )
  ) {
    errors.push(
      `Trigger httpMethods must list at least one of: ${HTTP_METHODS.join(', ')}`,
    );
  }

  // Declared either way, so a route is never public by omission
  if (!isBoolean(isAuthRequired)) {
    errors.push('Trigger isAuthRequired must be true or false');
  }

  if (
    isDefined(forwardedRequestHeaders) &&
    !(
      Array.isArray(forwardedRequestHeaders) &&
      forwardedRequestHeaders.every(isString)
    )
  ) {
    errors.push('Trigger forwardedRequestHeaders must be a list of names');
  }

  return errors;
};

const getSettingsErrors = (
  trigger: LooseEnumValues<TriggerManifest>,
): string[] => {
  if (!TRIGGER_MANIFEST_TYPES.includes(trigger.type)) {
    return [
      `Trigger type must be one of: ${TRIGGER_MANIFEST_TYPES.join(', ')}`,
    ];
  }

  if (!isPlainObject(trigger.settings)) {
    return ['Trigger must have settings'];
  }

  if (trigger.type === 'CRON') {
    return getCronSettingsErrors(trigger.settings);
  }

  if (trigger.type === 'ROUTE') {
    return [
      ...getRouteSettingsErrors(trigger.settings),
      ...(isDefined(trigger.agentUniversalIdentifier)
        ? ['A ROUTE trigger can only run a logic function']
        : []),
    ];
  }

  return isAppEventTriggerManifestSettings(trigger.settings)
    ? getAppEventTriggerSettingsErrors({
        settings: trigger.settings,
        subject: 'Trigger',
      })
    : getRecordEventTriggerSettingsErrors({
        settings: trigger.settings,
        subject: 'Trigger',
        isObjectRequired: isDefined(trigger.agentUniversalIdentifier),
      });
};

export const defineTrigger: DefineEntity<TriggerManifest> = (config) => {
  const errors: string[] = [];
  const {
    universalIdentifier,
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    targetSettings,
    isActive,
  } = config;

  if (!uuidValidate(universalIdentifier)) {
    errors.push('Trigger universalIdentifier must be a valid UUID');
  }

  const targetUniversalIdentifiers = [
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
  ].filter(isDefined);

  if (
    targetUniversalIdentifiers.length !== 1 ||
    !targetUniversalIdentifiers.every((targetUniversalIdentifier) =>
      uuidValidate(targetUniversalIdentifier),
    )
  ) {
    errors.push(
      'Trigger must set either logicFunctionUniversalIdentifier or agentUniversalIdentifier to a valid UUID',
    );
  }

  if (isDefined(targetSettings) && !isDefined(agentUniversalIdentifier)) {
    errors.push('Trigger targetSettings only apply to an agent');
  }

  if (
    (targetSettings?.instructions?.length ?? 0) >
    AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH
  ) {
    errors.push(
      `Trigger instructions cannot exceed ${AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH} characters`,
    );
  }

  if (isDefined(isActive) && !isBoolean(isActive)) {
    errors.push('Trigger isActive must be true or false');
  }

  errors.push(...getSettingsErrors(config));

  return createValidationResult({ config, errors });
};
