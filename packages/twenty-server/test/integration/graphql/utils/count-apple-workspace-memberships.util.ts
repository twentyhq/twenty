import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const countAppleWorkspaceMemberships = async (
  email: string,
): Promise<number> => {
  const [{ count }] = await testDataSource.query(
    `SELECT count(*)::int AS count FROM core."userWorkspace" "userWorkspace"
     JOIN core."user" "user" ON "user".id = "userWorkspace"."userId"
     WHERE "user".email = $1 AND "userWorkspace"."workspaceId" = $2
     AND "userWorkspace"."deletedAt" IS NULL`,
    [email, SEED_APPLE_WORKSPACE_ID],
  );

  return count;
};
