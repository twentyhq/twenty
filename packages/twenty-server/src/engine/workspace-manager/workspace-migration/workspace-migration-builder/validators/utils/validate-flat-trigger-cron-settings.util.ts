import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { CronExpressionParser } from 'cron-parser';
import { type UniversalTriggerSettings } from 'twenty-shared/application';
import {
  CRON_TRIGGER_MAX_SPREAD_MS,
  CRON_TRIGGER_MIN_SPREAD_MS,
  isValidCronTriggerSpreadMs,
} from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const isValidCronPattern = (pattern: string): boolean => {
  try {
    CronExpressionParser.parse(pattern);

    return true;
  } catch {
    return false;
  }
};

export const validateFlatTriggerCronSettings = ({
  universalSettings: { pattern, spreadMs },
}: {
  universalSettings: Pick<
    UniversalTriggerSettings<'CRON'>,
    'pattern' | 'spreadMs'
  >;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const errors: FlatEntityValidationError<TriggerExceptionCode>[] = [];

  if (!isNonEmptyString(pattern) || !isValidCronPattern(pattern)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Cron triggers need a valid cron pattern such as "0 9 * * 1"`,
      userFriendlyMessage: msg`Cron triggers need a valid cron pattern such as "0 9 * * 1"`,
    });
  }

  if (isDefined(spreadMs) && !isValidCronTriggerSpreadMs(spreadMs)) {
    errors.push({
      code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
      message: t`Cron trigger spreadMs must be an integer between ${CRON_TRIGGER_MIN_SPREAD_MS} and ${CRON_TRIGGER_MAX_SPREAD_MS}`,
      userFriendlyMessage: msg`Cron trigger spread must be between 2 minutes and 24 hours.`,
    });
  }

  return errors;
};
