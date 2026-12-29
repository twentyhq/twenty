import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type UniversalTriggerSettings } from 'twenty-shared/application';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateFlatTriggerOnceSettings = ({
  universalSettings: { at },
}: {
  universalSettings: Pick<UniversalTriggerSettings<'ONCE'>, 'at'>;
}): FlatEntityValidationError<TriggerExceptionCode>[] =>
  isNonEmptyString(at) && !Number.isNaN(Date.parse(at))
    ? []
    : [
        {
          code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
          message: t`A trigger that fires once needs an ISO date and time`,
          userFriendlyMessage: msg`A trigger that fires once needs a date and time`,
        },
      ];
