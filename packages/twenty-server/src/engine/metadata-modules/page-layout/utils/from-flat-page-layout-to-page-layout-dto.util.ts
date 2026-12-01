import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';

export const fromFlatPageLayoutToPageLayoutDto = (
  flatPageLayout: FlatPageLayout,
): Omit<PageLayoutDTO, 'tabs' | 'filters'> => {
  const {
    createdAt,
    updatedAt,
    deletedAt,
    tabIds: _tabIds,
    filterIds: _filterIds,
    defaultTabToFocusOnMobileAndSidePanelId,
    ...rest
  } = flatPageLayout;

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
    deletedAt: deletedAt ? new Date(deletedAt) : null,
    defaultTabToFocusOnMobileAndSidePanelId:
      defaultTabToFocusOnMobileAndSidePanelId ?? undefined,
  };
};
