import { HTTPMethod } from 'twenty-shared/types';
import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
  HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS,
  isValidCronTriggerSpreadMs,
  isValidHttpRouteTriggerRateLimit,
  LOGIC_FUNCTION_MAX_RETRY_LIMIT,
} from 'twenty-shared/logic-function';
import { isAppEventTriggerManifestSettings } from 'twenty-shared/application';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionConfig } from '@/sdk/define/logic-functions/logic-function-config';
import { createValidationResult } from '@/sdk/define/common/utils/create-validation-result';
import { getAppEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-app-event-trigger-settings-errors';
import { getDatabaseEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-database-event-trigger-settings-errors';
import { getRecordEventTriggerSettingsErrors } from '@/sdk/define/common/utils/get-record-event-trigger-settings-errors';
import type { DefineEntity } from '@/sdk/define/common/types/define-entity.type';

export const defineLogicFunction: DefineEntity<LogicFunctionConfig> = (
  config,
) => {
  const errors = [];

  if (!config.universalIdentifier) {
    errors.push('Logic function must have a universalIdentifier');
  }

  if (!config.handler) {
    errors.push('Logic function must have a handler');
  }

  if (typeof config.handler !== 'function') {
    errors.push('Logic function handler must be a function');
  }

  if (config.httpRouteTriggerSettings) {
    if (!config.httpRouteTriggerSettings.path) {
      errors.push('Route trigger must have a path');
    }
    if (!config.httpRouteTriggerSettings.httpMethod) {
      errors.push('Route trigger must have an httpMethod');
    }

    if (
      isDefined(config.httpRouteTriggerSettings.rateLimit) &&
      !isValidHttpRouteTriggerRateLimit(
        config.httpRouteTriggerSettings.rateLimit,
      )
    ) {
      errors.push(
        `Route trigger rateLimit must have an integer limit of at least 1 and an integer windowSeconds between 1 and ${HTTP_ROUTE_TRIGGER_RATE_LIMIT_MAX_WINDOW_SECONDS}`,
      );
    }
  }

  if (
    config.serverRouteTriggerSettings?.httpMethods?.some(
      (httpMethod) =>
        httpMethod !== HTTPMethod.GET && httpMethod !== HTTPMethod.POST,
    )
  ) {
    errors.push(
      'Server route trigger only supports the GET and POST http methods',
    );
  }

  if (
    isDefined(config.onJobFailure) &&
    typeof config.onJobFailure !== 'function'
  ) {
    errors.push('Logic function onJobFailure must be a function');
  }

  if (
    isDefined(config.retryLimit) &&
    (!Number.isInteger(config.retryLimit) ||
      config.retryLimit < 0 ||
      config.retryLimit > LOGIC_FUNCTION_MAX_RETRY_LIMIT)
  ) {
    errors.push(
      `Logic function retryLimit must be an integer between 0 and ${LOGIC_FUNCTION_MAX_RETRY_LIMIT}`,
    );
  }

  if (
    isDefined(config.requiredPermissionFlagUniversalIdentifiers) &&
    (!Array.isArray(config.requiredPermissionFlagUniversalIdentifiers) ||
      !config.requiredPermissionFlagUniversalIdentifiers.every(
        isNonEmptyString,
      ))
  ) {
    errors.push(
      'Logic function requiredPermissionFlagUniversalIdentifiers must be a list of permission flag universal identifiers',
    );
  }

  if (config.cronTriggerSettings) {
    if (!config.cronTriggerSettings.pattern) {
      errors.push('Cron trigger must have a pattern');
    }

    if (
      isDefined(config.cronTriggerSettings.spreadMs) &&
      !isValidCronTriggerSpreadMs(config.cronTriggerSettings.spreadMs)
    ) {
      errors.push(
        `Cron trigger spreadMs must be an integer between ${CRON_TRIGGER_MIN_SPREAD_MS} and ${CRON_TRIGGER_MAX_SPREAD_MS}`,
      );
    }
  }

  if (
    isDefined(config.eventTriggerSettings) &&
    isDefined(config.databaseEventTriggerSettings)
  ) {
    errors.push(
      'Set eventTriggerSettings or databaseEventTriggerSettings, not both',
    );
  }

  if (isDefined(config.eventTriggerSettings)) {
    const settings = config.eventTriggerSettings;
    const subject = 'Event trigger';

    if (isAppEventTriggerManifestSettings(settings)) {
      errors.push(...getAppEventTriggerSettingsErrors({ settings, subject }));
    } else {
      errors.push(
        ...getRecordEventTriggerSettingsErrors({ settings, subject }),
      );
    }
  }

  // TODO: remove with the legacy databaseEventTriggerSettings / DATABASE_EVENT manifest form
  if (isDefined(config.databaseEventTriggerSettings)) {
    errors.push(
      ...getDatabaseEventTriggerSettingsErrors({
        settings: config.databaseEventTriggerSettings,
        subject: 'Database event trigger',
        replacement: "eventTriggerSettings with on: 'recordEvent'",
      }),
    );
  }

  return createValidationResult({
    config,
    errors,
  });
};
