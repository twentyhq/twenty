import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { MoveViewIsPrivateOverridesToColumnSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-instance-command-slow-1796688631978-move-view-is-private-overrides-to-column';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

jest.useRealTimers();

type ViewPrivacyRow = {
  id: string;
  isPrivate: boolean;
  overrides: Record<string, unknown> | null;
};

type ApplicationViewRow = ViewPrivacyRow & {
  ownerApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
};

describe('2-72 slow instance command 1796688631978 - move view isPrivate overrides to the column (integration)', () => {
  let command: MoveViewIsPrivateOverridesToColumnSlowInstanceCommand;
  let originalRows: ViewPrivacyRow[] = [];

  beforeAll(() => {
    command = new MoveViewIsPrivateOverridesToColumnSlowInstanceCommand(
      getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService'),
    );
  });

  const findApplicationViews = async (
    count: number,
  ): Promise<ApplicationViewRow[]> => {
    const rows: ApplicationViewRow[] = await globalThis.testDataSource.query(
      `SELECT
        "view"."id",
        "view"."isPrivate",
        "view"."overrides",
        "ownerApplication"."universalIdentifier" AS "ownerApplicationUniversalIdentifier",
        "customApplication"."universalIdentifier" AS "workspaceCustomApplicationUniversalIdentifier"
      FROM "core"."view" AS "view"
      JOIN "core"."workspace" AS "workspace" ON "workspace"."id" = "view"."workspaceId"
      JOIN "core"."application" AS "ownerApplication" ON "ownerApplication"."id" = "view"."applicationId"
      JOIN "core"."application" AS "customApplication" ON "customApplication"."id" = "workspace"."workspaceCustomApplicationId"
      WHERE "view"."workspaceId" = $1
        AND "view"."isPrivate" = false
        AND "view"."applicationId" <> "workspace"."workspaceCustomApplicationId"
      ORDER BY "view"."id"
      LIMIT $2`,
      [SEED_APPLE_WORKSPACE_ID, count],
    );

    originalRows = rows.map(({ id, isPrivate, overrides }) => ({
      id,
      isPrivate,
      overrides,
    }));

    return rows;
  };

  const setViewPrivacy = async ({
    id,
    isPrivate,
    overrides,
  }: ViewPrivacyRow) => {
    await globalThis.testDataSource.query(
      `UPDATE "core"."view" SET "isPrivate" = $2, "overrides" = $3 WHERE "id" = $1`,
      [id, isPrivate, overrides],
    );
  };

  const findViewPrivacy = async (
    viewId: string,
  ): Promise<Omit<ViewPrivacyRow, 'id'>> => {
    const [{ isPrivate, overrides }] = await globalThis.testDataSource.query(
      `SELECT "isPrivate", "overrides" FROM "core"."view" WHERE "id" = $1`,
      [viewId],
    );

    return { isPrivate, overrides };
  };

  afterEach(async () => {
    for (const originalRow of originalRows) {
      await setViewPrivacy(originalRow);
    }
    originalRows = [];
  });

  it('moves the effective isPrivate override into the column and strips it from the overrides', async () => {
    const [
      legacyView,
      workspaceOverriddenView,
      ownerOverriddenView,
      untouchedView,
    ] = await findApplicationViews(4);

    const workspaceAuthor =
      workspaceOverriddenView.workspaceCustomApplicationUniversalIdentifier;
    const ownerAuthor =
      workspaceOverriddenView.ownerApplicationUniversalIdentifier;

    await setViewPrivacy({
      id: legacyView.id,
      isPrivate: false,
      overrides: { isPrivate: true, name: 'Mine' },
    });
    await setViewPrivacy({
      id: workspaceOverriddenView.id,
      isPrivate: false,
      overrides: {
        [workspaceAuthor]: { isPrivate: false },
        [ownerAuthor]: { isPrivate: true },
      },
    });
    await setViewPrivacy({
      id: ownerOverriddenView.id,
      isPrivate: false,
      overrides: {
        [ownerOverriddenView.ownerApplicationUniversalIdentifier]: {
          isPrivate: true,
          name: 'Renamed',
        },
      },
    });
    await setViewPrivacy({
      id: untouchedView.id,
      isPrivate: false,
      overrides: { [workspaceAuthor]: { name: 'Untouched' } },
    });

    await command.runDataMigration(globalThis.testDataSource);

    expect(await findViewPrivacy(legacyView.id)).toEqual({
      isPrivate: true,
      overrides: { name: 'Mine' },
    });
    expect(await findViewPrivacy(workspaceOverriddenView.id)).toEqual({
      isPrivate: false,
      overrides: { [workspaceAuthor]: {}, [ownerAuthor]: {} },
    });
    expect(await findViewPrivacy(ownerOverriddenView.id)).toEqual({
      isPrivate: true,
      overrides: {
        [ownerOverriddenView.ownerApplicationUniversalIdentifier]: {
          name: 'Renamed',
        },
      },
    });
    expect(await findViewPrivacy(untouchedView.id)).toEqual({
      isPrivate: false,
      overrides: { [workspaceAuthor]: { name: 'Untouched' } },
    });
  });
});
