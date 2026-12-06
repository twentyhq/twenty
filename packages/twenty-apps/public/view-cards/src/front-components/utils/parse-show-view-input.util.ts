import { isNonEmptyString } from '@sniptt/guards';

import { toPlainRecord } from 'src/front-components/utils/to-plain-record.util';
import { type ShowViewInput } from 'src/logic-functions/types/show-view-input.type';

export const parseShowViewInput = (
  value: unknown,
): ShowViewInput | undefined => {
  const viewId = toPlainRecord(value)?.viewId;

  return isNonEmptyString(viewId) ? { viewId } : undefined;
};
