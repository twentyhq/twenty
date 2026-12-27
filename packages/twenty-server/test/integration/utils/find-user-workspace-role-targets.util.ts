import { PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX } from 'src/engine/permissions/internal/principal-base-access-role/constants/principal-base-access-role.constant';

export const findUserWorkspaceRoleTargets = ({
  userWorkspaceId,
}: {
  userWorkspaceId: string;
}): Promise<{ roleId: string }[]> =>
  globalThis.testDataSource.query(
    `SELECT "roleTarget"."roleId" FROM core."roleTarget" AS "roleTarget"
     JOIN core."role" AS "role" ON "role"."id" = "roleTarget"."roleId"
     WHERE "roleTarget"."userWorkspaceId" = $1
       AND NOT ("role"."isSystemSideEffect" AND "role"."label" LIKE $2)`,
    [userWorkspaceId, `${PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX}%`],
  );
