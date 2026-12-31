import { getLogicFunctionTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

// Declared by cronTriggerSettings, eventTriggerSettings or httpRouteTriggerSettings, not in the triggers list
export const isLogicFunctionSingleSettingTrigger = ({
  universalIdentifier,
  applicationUniversalIdentifier,
  logicFunctionUniversalIdentifier,
  type,
}: Pick<
  UniversalFlatTrigger,
  | 'universalIdentifier'
  | 'applicationUniversalIdentifier'
  | 'logicFunctionUniversalIdentifier'
  | 'type'
>): boolean =>
  isDefined(logicFunctionUniversalIdentifier) &&
  type !== 'ONCE' &&
  universalIdentifier ===
    getLogicFunctionTriggerUniversalIdentifier({
      applicationUniversalIdentifier,
      logicFunctionUniversalIdentifier,
      triggerType: type,
    });
