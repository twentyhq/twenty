import { type ItemPermissionFlagType } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { PageLayoutType } from 'twenty-shared/types';
import { assertUnreachable } from 'twenty-shared/utils';

import { type PageLayoutWriteAction } from 'src/engine/metadata-modules/page-layout-access/types/page-layout-write-action.type';

const PAGE_PERMISSION_FLAG_BY_ACTION = {
  create: ItemPermissionFlag.PAGE_CREATE,
  update: ItemPermissionFlag.PAGE_UPDATE,
  delete: ItemPermissionFlag.PAGE_DELETE,
} satisfies Record<PageLayoutWriteAction, ItemPermissionFlagType>;

export const getPageLayoutPermissionFlag = ({
  type,
  action,
}: {
  type: PageLayoutType;
  action: PageLayoutWriteAction;
}): ItemPermissionFlagType => {
  switch (type) {
    case PageLayoutType.DASHBOARD:
    case PageLayoutType.STANDALONE_PAGE:
      return PAGE_PERMISSION_FLAG_BY_ACTION[action];
    case PageLayoutType.RECORD_PAGE:
    case PageLayoutType.RECORD_INDEX:
    case PageLayoutType.RECORD_FORM:
      return ItemPermissionFlag.RECORD_LAYOUT_UPDATE;
    default:
      return assertUnreachable(type);
  }
};
