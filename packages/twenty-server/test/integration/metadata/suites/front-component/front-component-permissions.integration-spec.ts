import { createFrontComponent } from 'test/integration/metadata/suites/front-component/utils/create-front-component.util';
import { deleteFrontComponent } from 'test/integration/metadata/suites/front-component/utils/delete-front-component.util';
import { findFrontComponent } from 'test/integration/metadata/suites/front-component/utils/find-front-component.util';
import { findFrontComponents } from 'test/integration/metadata/suites/front-component/utils/find-front-components.util';
import { generateFrontComponentApplicationTokenPair } from 'test/integration/metadata/suites/front-component/utils/generate-front-component-application-token-pair.util';
import { updateFrontComponent } from 'test/integration/metadata/suites/front-component/utils/update-front-component.util';
import { createRoleWithPermissionFlags } from 'test/integration/metadata/suites/role/utils/create-role-with-permission-flags.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import request from 'supertest';
import { type TwentyPermissionFlag } from 'twenty-shared/application';
import { ItemPermissionFlag } from 'twenty-shared/constants';

import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const token = APPLE_JONY_MEMBER_ACCESS_TOKEN;

const fetchBuiltComponent = (frontComponentId: string) =>
  request(`http://localhost:${APP_PORT}`)
    .get(`/rest/front-components/${frontComponentId}`)
    .set('Authorization', `Bearer ${token}`);

describe('Front component permissions', () => {
  let frontComponent: FrontComponentDTO;
  let memberRoleId: string;
  let roleId: string;

  const giveJonyARole = async (roleArguments: {
    permissionFlagKeys: TwentyPermissionFlag[];
    canAccessAllApplications: boolean;
  }) => {
    roleId = await createRoleWithPermissionFlags(roleArguments);

    await updateWorkspaceMemberRole({
      input: { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY, roleId },
      expectToFail: false,
    });
  };

  beforeAll(async () => {
    memberRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;

    const { data } = await findFrontComponents({ expectToFail: false });

    jestExpectToBeDefined(data.frontComponents[0]);
    frontComponent = data.frontComponents[0];
  });

  afterEach(async () => {
    await updateWorkspaceMemberRole({
      input: {
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        roleId: memberRoleId,
      },
      expectToFail: false,
    });
    await deleteOneRole({ input: { idToDelete: roleId }, expectToFail: false });
  });

  it('should let a role that can access the application use its components', async () => {
    await giveJonyARole({
      permissionFlagKeys: [],
      canAccessAllApplications: true,
    });

    const { data: listData } = await findFrontComponents({
      token,
      expectToFail: false,
    });
    const { data } = await findFrontComponent({
      input: { id: frontComponent.id },
      token,
      expectToFail: false,
    });

    expect(listData.frontComponents.map(({ id }) => id)).toContain(
      frontComponent.id,
    );
    expect(data.frontComponent?.id).toBe(frontComponent.id);
    expect((await fetchBuiltComponent(frontComponent.id)).status).not.toBe(403);

    await generateFrontComponentApplicationTokenPair({
      input: { applicationId: frontComponent.applicationId },
      token,
      expectToFail: false,
    });
  });

  it('should hide the components and refuse a token when the role cannot access the application', async () => {
    await giveJonyARole({
      permissionFlagKeys: [],
      canAccessAllApplications: false,
    });

    const { data: listData } = await findFrontComponents({
      token,
      expectToFail: false,
    });
    const { data } = await findFrontComponent({
      input: { id: frontComponent.id },
      token,
      expectToFail: false,
    });
    const { errors } = await generateFrontComponentApplicationTokenPair({
      input: { applicationId: frontComponent.applicationId },
      token,
      expectToFail: true,
    });

    expect(listData.frontComponents.map(({ id }) => id)).not.toContain(
      frontComponent.id,
    );
    expect(data.frontComponent).toBeNull();
    expect((await fetchBuiltComponent(frontComponent.id)).status).toBe(403);
    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('should check each action by itself', async () => {
    await giveJonyARole({
      permissionFlagKeys: [ItemPermissionFlag.FRONT_COMPONENT_UPDATE],
      canAccessAllApplications: true,
    });

    await updateFrontComponent({
      input: { id: frontComponent.id, update: { name: frontComponent.name } },
      token,
      expectToFail: false,
    });

    const { errors } = await deleteFrontComponent({
      input: { id: frontComponent.id },
      token,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('should refuse to create a component when the role cannot access the workspace application', async () => {
    await giveJonyARole({
      permissionFlagKeys: [ItemPermissionFlag.FRONT_COMPONENT_CREATE],
      canAccessAllApplications: false,
    });

    const { errors } = await createFrontComponent({
      input: {
        name: 'Unreachable component',
        componentName: 'UnreachableComponent',
        sourceComponentPath: 'src/front-components/unreachable.tsx',
        builtComponentPath: 'src/front-components/unreachable.mjs',
        builtComponentChecksum: 'checksum',
      },
      token,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe(ErrorCode.FORBIDDEN);
  });

  it('should refuse to change a component of an application the role cannot access', async () => {
    await giveJonyARole({
      permissionFlagKeys: [
        ItemPermissionFlag.FRONT_COMPONENT_UPDATE,
        ItemPermissionFlag.FRONT_COMPONENT_DELETE,
      ],
      canAccessAllApplications: false,
    });

    const { errors: updateErrors } = await updateFrontComponent({
      input: { id: frontComponent.id, update: { name: 'Renamed' } },
      token,
      expectToFail: true,
    });
    const { errors: deleteErrors } = await deleteFrontComponent({
      input: { id: frontComponent.id },
      token,
      expectToFail: true,
    });

    expect(updateErrors?.[0]?.extensions?.code).toBe(ErrorCode.NOT_FOUND);
    expect(deleteErrors?.[0]?.extensions?.code).toBe(ErrorCode.NOT_FOUND);
  });
});
