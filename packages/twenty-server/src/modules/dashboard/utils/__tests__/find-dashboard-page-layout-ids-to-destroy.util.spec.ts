import { PageLayoutType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatPageLayoutMaps } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout-maps.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { findDashboardPageLayoutIdsToDestroy } from 'src/modules/dashboard/utils/find-dashboard-page-layout-ids-to-destroy.util';

const DASHBOARD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_DASHBOARD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000002';
const RECORD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000003';
const RECORD_FORM_LAYOUT_ID = '20202020-0000-4000-8000-000000000004';
const STANDALONE_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000005';
const MISSING_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000006';

const buildFlatPageLayout = (id: string, type: PageLayoutType) =>
  ({ id, universalIdentifier: id, type }) as FlatPageLayout;

const flatPageLayoutMaps: FlatPageLayoutMaps = [
  buildFlatPageLayout(DASHBOARD_PAGE_LAYOUT_ID, PageLayoutType.DASHBOARD),
  buildFlatPageLayout(OTHER_DASHBOARD_PAGE_LAYOUT_ID, PageLayoutType.DASHBOARD),
  buildFlatPageLayout(RECORD_PAGE_LAYOUT_ID, PageLayoutType.RECORD_PAGE),
  buildFlatPageLayout(RECORD_FORM_LAYOUT_ID, PageLayoutType.RECORD_FORM),
  buildFlatPageLayout(
    STANDALONE_PAGE_LAYOUT_ID,
    PageLayoutType.STANDALONE_PAGE,
  ),
].reduce<FlatPageLayoutMaps>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

describe('findDashboardPageLayoutIdsToDestroy', () => {
  it('should return the dashboard layouts no remaining dashboard uses', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [
          DASHBOARD_PAGE_LAYOUT_ID,
          OTHER_DASHBOARD_PAGE_LAYOUT_ID,
        ],
        flatPageLayoutMaps,
        remainingDashboards: [{ pageLayoutId: null }],
      }),
    ).toEqual([DASHBOARD_PAGE_LAYOUT_ID, OTHER_DASHBOARD_PAGE_LAYOUT_ID]);
  });

  it('should keep a layout another dashboard still uses', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [
          DASHBOARD_PAGE_LAYOUT_ID,
          OTHER_DASHBOARD_PAGE_LAYOUT_ID,
        ],
        flatPageLayoutMaps,
        remainingDashboards: [{ pageLayoutId: DASHBOARD_PAGE_LAYOUT_ID }],
      }),
    ).toEqual([OTHER_DASHBOARD_PAGE_LAYOUT_ID]);
  });

  it('should keep every layout that is not a dashboard layout', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [
          RECORD_PAGE_LAYOUT_ID,
          RECORD_FORM_LAYOUT_ID,
          STANDALONE_PAGE_LAYOUT_ID,
        ],
        flatPageLayoutMaps,
        remainingDashboards: [],
      }),
    ).toEqual([]);
  });

  it('should return a layout shared by the destroyed dashboards once', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [DASHBOARD_PAGE_LAYOUT_ID, DASHBOARD_PAGE_LAYOUT_ID],
        flatPageLayoutMaps,
        remainingDashboards: [],
      }),
    ).toEqual([DASHBOARD_PAGE_LAYOUT_ID]);
  });

  it('should ignore a layout that no longer exists', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [MISSING_PAGE_LAYOUT_ID],
        flatPageLayoutMaps,
        remainingDashboards: [],
      }),
    ).toEqual([]);
  });
});
