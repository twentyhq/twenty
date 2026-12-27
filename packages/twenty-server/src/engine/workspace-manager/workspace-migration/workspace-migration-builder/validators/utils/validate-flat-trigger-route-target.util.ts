import { msg, t } from '@lingui/core/macro';
import { type UniversalTriggerSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

// A logic function is called at the path it declares, a workflow at its own address, an agent at neither
export const validateFlatTriggerRouteTarget = ({
  flatTrigger: {
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    universalSettings: { path },
  },
}: {
  flatTrigger: Pick<
    UniversalFlatTrigger,
    'logicFunctionUniversalIdentifier' | 'agentUniversalIdentifier'
  > & { universalSettings: UniversalTriggerSettings<'ROUTE'> };
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  if (isDefined(agentUniversalIdentifier)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`A route trigger cannot start an agent`,
        userFriendlyMessage: msg`A route trigger cannot start an agent`,
      },
    ];
  }

  if (isDefined(logicFunctionUniversalIdentifier) && !isDefined(path)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`A route trigger that starts a logic function needs a path`,
        userFriendlyMessage: msg`A route trigger that starts a logic function needs a path`,
      },
    ];
  }

  if (!isDefined(logicFunctionUniversalIdentifier) && isDefined(path)) {
    return [
      {
        code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
        message: t`A route trigger that starts a workflow takes no path`,
        userFriendlyMessage: msg`A route trigger that starts a workflow takes no path`,
      },
    ];
  }

  return [];
};
