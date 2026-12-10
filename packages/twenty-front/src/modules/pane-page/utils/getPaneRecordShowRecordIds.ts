import { isDefined } from 'twenty-shared/utils';

import { getPaneRecordShowRecordIdByPanePosition } from '@/pane-page/utils/getPaneRecordShowRecordIdByPanePosition';

export const getPaneRecordShowRecordIds = (pathname: string): string[] =>
  Object.values(getPaneRecordShowRecordIdByPanePosition(pathname)).filter(
    isDefined,
  );
