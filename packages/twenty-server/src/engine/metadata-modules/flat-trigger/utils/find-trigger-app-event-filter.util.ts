import { isDefined, printStoredExpressionTree } from 'twenty-shared/utils';

import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';

export const findTriggerAppEventFilter = (
  flatTrigger: FlatTrigger,
): { connectedAccountId?: string; condition?: string } => {
  if (!isFlatTriggerOfType(flatTrigger, 'APP_EVENT')) {
    return {};
  }

  const { connectedAccountId, conditionTree } = flatTrigger.universalSettings;
  const condition = printStoredExpressionTree({
    tree: conditionTree,
    fields: [],
  });

  return {
    ...(isDefined(connectedAccountId) && { connectedAccountId }),
    ...(isDefined(condition) && { condition }),
  };
};
