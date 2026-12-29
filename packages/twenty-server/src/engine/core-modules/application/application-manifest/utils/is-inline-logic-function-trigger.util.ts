import { getLogicFunctionTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

// The source of the logic function declares it, so exporting it again would declare it twice
export const isInlineLogicFunctionTrigger = ({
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
