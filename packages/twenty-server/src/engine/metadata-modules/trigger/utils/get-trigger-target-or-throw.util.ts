import { isNonEmptyString } from '@sniptt/guards';

import {
  TriggerException,
  TriggerExceptionCode,
} from 'src/engine/metadata-modules/trigger/trigger.exception';
import { type TriggerTargetIds } from 'src/engine/metadata-modules/trigger/types/trigger-target-ids.type';
import { type TriggerTarget } from 'src/engine/metadata-modules/trigger/types/trigger-target.type';

export const getTriggerTargetOrThrow = ({
  logicFunctionId,
  agentId,
  workflowId,
}: TriggerTargetIds): TriggerTarget => {
  const targets: TriggerTarget[] = [
    ...(isNonEmptyString(logicFunctionId)
      ? [{ kind: 'logicFunction' as const, id: logicFunctionId }]
      : []),
    ...(isNonEmptyString(agentId)
      ? [{ kind: 'agent' as const, id: agentId }]
      : []),
    ...(isNonEmptyString(workflowId)
      ? [{ kind: 'workflow' as const, id: workflowId }]
      : []),
  ];

  if (targets.length !== 1) {
    throw new TriggerException({
      message:
        'Pass exactly one target: logicFunctionId, agentId or workflowId',
      code: TriggerExceptionCode.TRIGGER_MISSING_TARGET,
    });
  }

  return targets[0];
};
