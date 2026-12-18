import { PageLayoutType } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatPageLayoutMaps } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout-maps.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { findDashboardPageLayoutIdsToDestroy } from 'src/modules/dashboard/utils/find-dashboard-page-layout-ids-to-destroy.util';

const DASHBOARD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_DASHBOARD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000002';
const RECORD_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000003';
const RECORD_FORM_LAYOUT_ID = '20202020-0000-4000-8000-000000000004';
const STANDALONE_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000005';
const MISSING_PAGE_LAYOUT_ID = '20202020-0000-4000-8000-000000000006';
const STANDARD_DASHBOARD_PAGE_LAYOUT_ID =
  '20202020-0000-4000-8000-000000000007';
const INSTALLED_APP_DASHBOARD_PAGE_LAYOUT_ID =
  '20202020-0000-4000-8000-000000000008';
const CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000009';
const INSTALLED_APPLICATION_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-000000000010';

const buildFlatPageLayout = ({
  id,
  type,
  applicationUniversalIdentifier = CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
}: {
  id: string;
  type: PageLayoutType;
  applicationUniversalIdentifier?: string;
}) =>
  ({
    id,
    universalIdentifier: id,
    type,
    applicationUniversalIdentifier,
  }) as FlatPageLayout;

const flatPageLayoutMaps: FlatPageLayoutMaps = [
  buildFlatPageLayout({
    id: DASHBOARD_PAGE_LAYOUT_ID,
    type: PageLayoutType.DASHBOARD,
  }),
  buildFlatPageLayout({
    id: OTHER_DASHBOARD_PAGE_LAYOUT_ID,
    type: PageLayoutType.DASHBOARD,
  }),
  buildFlatPageLayout({
    id: RECORD_PAGE_LAYOUT_ID,
    type: PageLayoutType.RECORD_PAGE,
  }),
  buildFlatPageLayout({
    id: RECORD_FORM_LAYOUT_ID,
    type: PageLayoutType.RECORD_FORM,
  }),
  buildFlatPageLayout({
    id: STANDALONE_PAGE_LAYOUT_ID,
    type: PageLayoutType.STANDALONE_PAGE,
  }),
  buildFlatPageLayout({
    id: STANDARD_DASHBOARD_PAGE_LAYOUT_ID,
    type: PageLayoutType.DASHBOARD,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION.universalIdentifier,
  }),
  buildFlatPageLayout({
    id: INSTALLED_APP_DASHBOARD_PAGE_LAYOUT_ID,
    type: PageLayoutType.DASHBOARD,
    applicationUniversalIdentifier: INSTALLED_APPLICATION_UNIVERSAL_IDENTIFIER,
  }),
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
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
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
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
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
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });

  it('should keep a dashboard layout the workspace does not own', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [
          STANDARD_DASHBOARD_PAGE_LAYOUT_ID,
          INSTALLED_APP_DASHBOARD_PAGE_LAYOUT_ID,
        ],
        flatPageLayoutMaps,
        remainingDashboards: [],
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });

  it('should return a layout shared by the destroyed dashboards once', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [DASHBOARD_PAGE_LAYOUT_ID, DASHBOARD_PAGE_LAYOUT_ID],
        flatPageLayoutMaps,
        remainingDashboards: [],
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([DASHBOARD_PAGE_LAYOUT_ID]);
  });

  it('should ignore a layout that no longer exists', () => {
    expect(
      findDashboardPageLayoutIdsToDestroy({
        pageLayoutIds: [MISSING_PAGE_LAYOUT_ID],
        flatPageLayoutMaps,
        remainingDashboards: [],
        workspaceCustomApplicationUniversalIdentifier:
          CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
      }),
    ).toEqual([]);
  });
});
