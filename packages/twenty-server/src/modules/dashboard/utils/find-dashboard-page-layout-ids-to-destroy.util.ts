import { PageLayoutType } from 'twenty-shared/types';

import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutMaps } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout-maps.type';
import { belongsToTwentyStandardApp } from 'src/engine/metadata-modules/utils/belongs-to-twenty-standard-app.util';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

export const findDashboardPageLayoutIdsToDestroy = ({
  pageLayoutIds,
  flatPageLayoutMaps,
  remainingDashboards,
}: {
  pageLayoutIds: string[];
  flatPageLayoutMaps: FlatPageLayoutMaps;
  remainingDashboards: Pick<DashboardWorkspaceEntity, 'pageLayoutId'>[];
}): string[] => {
  const pageLayoutIdsInUse = new Set(
    remainingDashboards.map(({ pageLayoutId }) => pageLayoutId),
  );

  return findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityMaps: flatPageLayoutMaps,
    flatEntityIds: [...new Set(pageLayoutIds)],
  })
    .filter(
      (flatPageLayout) =>
        flatPageLayout.type === PageLayoutType.DASHBOARD &&
        !belongsToTwentyStandardApp(flatPageLayout) &&
        !pageLayoutIdsInUse.has(flatPageLayout.id),
    )
    .map(({ id }) => id);
};
