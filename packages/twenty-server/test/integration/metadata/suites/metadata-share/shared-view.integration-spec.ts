/* @license Enterprise */

import gql from 'graphql-tag';
import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { setMetadataShare } from 'test/integration/metadata/suites/metadata-share/utils/set-metadata-share.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { updateOneViewField } from 'test/integration/metadata/suites/view-field/utils/update-one-view-field.util';
import { createViewWithChildren } from 'test/integration/metadata/suites/view/utils/create-view-with-children.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findOneView } from 'test/integration/metadata/suites/view/utils/find-one-view.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

type TestView = Awaited<ReturnType<typeof createViewWithChildren>>;

const shareWithJony = ({
  viewId,
  accessLevel,
}: {
  viewId: string;
  accessLevel: MetadataShareAccessLevel;
}) =>
  setMetadataShare({
    metadataName: 'VIEW',
    metadataId: viewId,
    workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    accessLevel,
    token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
  });

const findViewHash = async (token: string) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query FindMinimalMetadata {
          minimalMetadata {
            collectionHashes {
              collectionName
              hash
            }
          }
        }
      `,
    },
    token,
  );

  return response.body.data.minimalMetadata.collectionHashes.find(
    ({ collectionName }: { collectionName: string }) =>
      collectionName === 'view',
  )?.hash;
};

const findCallerPermissions = async ({ viewId }: TestView, token: string) => {
  const { data } = await findOneView({
    viewId,
    gqlFields: 'callerPermissions { canUpdate canDelete canShare }',
    expectToFail: false,
    token,
  });

  return data.getView;
};

describe('Sharing a private view with a member', () => {
  let view: TestView;
  let otherPrivateView: TestView;
  let granteeToken: string;
  let cleanupGrantee: () => Promise<void>;

  const updateErrorCode = async (
    { viewId }: TestView,
    input: { name?: string; isPrivate?: boolean } = { name: 'Renamed' },
  ) => {
    const { errors } = await updateOneView({
      viewId,
      input: { id: viewId, ...input },
      gqlFields: 'id',
      token: granteeToken,
    });

    return errors?.[0]?.extensions?.code;
  };

  const updateFieldErrorCode = async ({ childIdByChildName }: TestView) => {
    const { errors } = await updateOneViewField({
      input: { id: childIdByChildName['view field'], update: { size: 200 } },
      gqlFields: 'id',
      expectToFail: null,
      token: granteeToken,
    });

    return errors?.[0]?.extensions?.code;
  };

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: true,
      expectToFail: false,
    });

    view = await createViewWithChildren({
      name: 'Shared view',
      isPrivate: true,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });
    otherPrivateView = await createViewWithChildren({
      name: 'Private view',
      isPrivate: true,
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    ({ token: granteeToken, cleanup: cleanupGrantee } =
      await arrangeMemberWithPermissionFlags({
        permissionFlagKeys: [ItemPermissionFlag.VIEW_CREATE],
        canAccessAllApplications: true,
      }));
  });

  afterAll(async () => {
    await cleanupGrantee();

    for (const { viewId } of [view, otherPrivateView]) {
      await destroyOneView({
        viewId,
        expectToFail: false,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
    }

    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_METADATA_SHARING_ENABLED,
      value: false,
      expectToFail: false,
    });
  });

  it('lets a viewer open it with its fields, not edit it', async () => {
    await shareWithJony({
      viewId: view.viewId,
      accessLevel: MetadataShareAccessLevel.VIEWER,
    });

    const { data } = await findOneView({
      viewId: view.viewId,
      gqlFields: 'id viewFields { id } viewSorts { id }',
      expectToFail: false,
      token: granteeToken,
    });

    expect(data.getView.viewFields?.map(({ id }) => id)).toContain(
      view.childIdByChildName['view field'],
    );
    expect(data.getView.viewSorts?.map(({ id }) => id)).toEqual([
      view.childIdByChildName['view sort'],
    ]);
    expect(await findCallerPermissions(view, granteeToken)).toEqual({
      callerPermissions: {
        canUpdate: false,
        canDelete: false,
        canShare: false,
      },
    });
    expect(await updateErrorCode(view)).toBe(ErrorCode.FORBIDDEN);
    expect(await updateFieldErrorCode(view)).toBe(ErrorCode.FORBIDDEN);
  });

  it('lists the shared view, not the other private ones', async () => {
    await shareWithJony({
      viewId: view.viewId,
      accessLevel: MetadataShareAccessLevel.VIEWER,
    });

    const { data } = await findViews({
      gqlFields: 'id isPrivate',
      expectToFail: false,
      token: granteeToken,
    });
    const privateViewIds = data.getViews
      .filter(({ isPrivate }) => isPrivate)
      .map(({ id }) => id);

    expect(privateViewIds).toContain(view.viewId);
    expect(privateViewIds).not.toContain(otherPrivateView.viewId);
    expect(await updateErrorCode(otherPrivateView)).toBe(
      ErrorCode.METADATA_VALIDATION_FAILED,
    );
  });

  it('lets an editor edit it and its fields, not list it for everyone or delete it', async () => {
    await shareWithJony({
      viewId: view.viewId,
      accessLevel: MetadataShareAccessLevel.EDITOR,
    });

    expect(await updateErrorCode(view)).toBeUndefined();
    expect(await updateFieldErrorCode(view)).toBeUndefined();
    expect(await updateErrorCode(view, { isPrivate: false })).toBe(
      ErrorCode.METADATA_VALIDATION_FAILED,
    );

    const { errors } = await destroyOneView({
      viewId: view.viewId,
      expectToFail: true,
      token: granteeToken,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('lets its creator do everything', async () => {
    expect(
      await findCallerPermissions(view, APPLE_JANE_ADMIN_ACCESS_TOKEN),
    ).toEqual({
      callerPermissions: { canUpdate: true, canDelete: true, canShare: true },
    });
  });

  it('gives the member their own version of the view list, so their browser loads it again', async () => {
    await shareWithJony({
      viewId: view.viewId,
      accessLevel: MetadataShareAccessLevel.VIEWER,
    });

    expect(await findViewHash(granteeToken)).not.toBe(
      await findViewHash(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    );
  });

  it('refuses to let someone run a view', async () => {
    const { body } = await shareWithJony({
      viewId: view.viewId,
      accessLevel: MetadataShareAccessLevel.RUNNER,
    });

    expect(body.errors).toHaveLength(1);
  });
});
