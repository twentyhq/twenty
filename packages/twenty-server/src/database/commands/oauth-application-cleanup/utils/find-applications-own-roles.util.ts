import { isDefined } from 'twenty-shared/utils';
import { type EntityManager, In } from 'typeorm';

import { type ApplicationOwnRole } from 'src/database/commands/oauth-application-cleanup/types/application-own-role.type';
import { isFullAccessRole } from 'src/database/commands/oauth-application-cleanup/utils/is-full-access-role.util';
import { RoleTargetEntity } from 'src/engine/metadata-modules/role-target/role-target.entity';

export const findApplicationsOwnRoles = async ({
  entityManager,
  applicationIds,
}: {
  entityManager: EntityManager;
  applicationIds: string[];
}): Promise<ApplicationOwnRole[]> => {
  const roleTargets = await entityManager.find(RoleTargetEntity, {
    where: { targetApplicationId: In(applicationIds) },
    relations: {
      role: {
        objectPermissions: true,
        fieldPermissions: true,
        roleApplications: true,
        rowLevelPermissionRules: true,
        rowLevelPermissionPredicates: true,
      },
    },
  });

  return roleTargets.flatMap(({ targetApplicationId, role }) =>
    isDefined(targetApplicationId)
      ? [
          {
            applicationId: targetApplicationId,
            roleId: role.id,
            isLimited: !isFullAccessRole(role),
          },
        ]
      : [],
  );
};
