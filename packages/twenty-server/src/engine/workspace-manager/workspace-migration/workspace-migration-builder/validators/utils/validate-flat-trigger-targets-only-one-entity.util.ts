import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateFlatTriggerTargetsOnlyOneEntity = ({
  flatTrigger,
}: {
  flatTrigger: Pick<
    UniversalFlatTrigger,
    | 'logicFunctionUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier'
    | 'inboxThreadId'
  >;
}): FlatEntityValidationError<TriggerExceptionCode>[] => {
  const definedIdentifiersCount = [
    isDefined(flatTrigger.logicFunctionUniversalIdentifier),
    isDefined(flatTrigger.agentUniversalIdentifier),
    isDefined(flatTrigger.workflowUniversalIdentifier),
    isDefined(flatTrigger.inboxThreadId),
  ].filter(Boolean).length;

  if (definedIdentifiersCount === 1) {
    return [];
  }

  return [
    {
      code: TriggerExceptionCode.TRIGGER_MISSING_TARGET,
      message: t`Trigger must have exactly one of: logicFunctionUniversalIdentifier, agentUniversalIdentifier, workflowUniversalIdentifier, or inboxThreadId`,
      userFriendlyMessage: msg`A trigger must start exactly one logic function, agent, workflow or conversation`,
    },
  ];
};
