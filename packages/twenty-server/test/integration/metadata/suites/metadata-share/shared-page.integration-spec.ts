/* @license Enterprise */

import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { setMetadataShare } from 'test/integration/metadata/suites/metadata-share/utils/set-metadata-share.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { findPageLayoutTabs } from 'test/integration/metadata/suites/page-layout-tab/utils/find-page-layout-tabs.util';
import { updateOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/update-one-page-layout-tab.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findPageLayouts } from 'test/integration/metadata/suites/page-layout/utils/find-page-layouts.util';
import { updateOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey, PageLayoutType } from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const createPrivatePage = async (name: string) => {
  const { data } = await createOnePageLayout({
    input: { name, type: PageLayoutType.STANDALONE_PAGE, isPrivate: true },
    gqlFields: 'id',
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    expectToFail: false,
  });

  return data.createPageLayout.id;
};

describe('Sharing a private page with a member', () => {
  let pageId: string;
  let otherPageId: string;
  let tabId: string;
  let granteeToken: string;
  let cleanupGrantee: () => Promise<void>;

  const shareWithJony = (accessLevel: MetadataShareAccessLevel) =>
    setMetadataShare({
      metadataName: 'PAGE_LAYOUT',
      metadataId: pageId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      accessLevel,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

  const updatePageErrorCode = async (
    input: { name?: string; isPrivate?: boolean } = { name: 'Renamed' },
  ) => {
    const { errors } = await updateOnePageLayout({
      input: { id: pageId, ...input },
      token: granteeToken,
      expectToFail: null,
    });

    return errors?.[0]?.extensions?.code;
  };

  const updateTabErrorCode = async () => {
    const { errors } = await updateOnePageLayoutTab({
      input: { id: tabId, title: 'Renamed' },
      token: granteeToken,
      expectToFail: null,
    });

    return errors?.[0]?.extensions?.code;
  };

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: true,
      expectToFail: false,
    });

    pageId = await createPrivatePage('Shared page');
    otherPageId = await createPrivatePage('Private page');

    const { data } = await createOnePageLayoutTab({
      input: { title: 'Tab', pageLayoutId: pageId, position: 0 },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      expectToFail: false,
    });

    tabId = data.createPageLayoutTab.id;

    ({ token: granteeToken, cleanup: cleanupGrantee } =
      await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [ItemPermissionFlag.PAGE_CREATE],
        canAccessAllApplications: true,
      }));
  });

  afterAll(async () => {
    await cleanupGrantee();

    for (const id of [pageId, otherPageId]) {
      await destroyOnePageLayout({
        input: { id },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
        expectToFail: false,
      });
    }

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  it('lets a viewer open it with its tabs, not edit it', async () => {
    expect(await updatePageErrorCode()).toBe(ErrorCode.NOT_FOUND);

    await shareWithJony(MetadataShareAccessLevel.VIEWER);

    const { data: tabData } = await findPageLayoutTabs({
      input: { pageLayoutId: pageId },
      gqlFields: 'id',
      token: granteeToken,
      expectToFail: false,
    });

    expect(tabData.getPageLayoutTabs.map(({ id }) => id)).toEqual([tabId]);
    expect(await updatePageErrorCode()).toBe(ErrorCode.FORBIDDEN);
    expect(await updateTabErrorCode()).toBe(ErrorCode.FORBIDDEN);
  });

  it('lists the shared page, not the other private ones', async () => {
    await shareWithJony(MetadataShareAccessLevel.VIEWER);

    const { data } = await findPageLayouts({
      input: {},
      gqlFields: 'id',
      token: granteeToken,
      expectToFail: false,
    });
    const pageIds = data.getPageLayouts.map(({ id }) => id);

    expect(pageIds).toContain(pageId);
    expect(pageIds).not.toContain(otherPageId);
  });

  it('lets an editor edit it and its tabs, not make it public or delete it', async () => {
    await shareWithJony(MetadataShareAccessLevel.EDITOR);

    expect(await updatePageErrorCode()).toBeUndefined();
    expect(await updateTabErrorCode()).toBeUndefined();
    expect(await updatePageErrorCode({ isPrivate: false })).toBe(
      ErrorCode.METADATA_VALIDATION_FAILED,
    );

    const { errors } = await destroyOnePageLayout({
      input: { id: pageId },
      token: granteeToken,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('refuses to let someone run a page', async () => {
    const { body } = await shareWithJony(MetadataShareAccessLevel.RUNNER);

    expect(body.errors).toHaveLength(1);
  });

  it('deletes its shares with it', async () => {
    const temporaryPageId = await createPrivatePage('Temporary page');

    await setMetadataShare({
      metadataName: 'PAGE_LAYOUT',
      metadataId: temporaryPageId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      accessLevel: MetadataShareAccessLevel.VIEWER,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    await destroyOnePageLayout({
      input: { id: temporaryPageId },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      expectToFail: false,
    });

    const shares = await globalThis.testDataSource.query(
      'SELECT 1 FROM core."rolePermissionFlag" WHERE "pageLayoutId" = $1',
      [temporaryPageId],
    );

    expect(shares).toEqual([]);
  });
});
