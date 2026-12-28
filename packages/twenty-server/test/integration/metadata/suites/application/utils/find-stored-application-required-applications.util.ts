import { type RequiredApplicationManifest } from 'twenty-shared/application';

export const findStoredApplicationRequiredApplications = async ({
  applicationUniversalIdentifier,
  workspaceId,
}: {
  applicationUniversalIdentifier: string;
  workspaceId: string;
}): Promise<RequiredApplicationManifest[]> => {
  const [application] = await global.testDataSource.query(
    `SELECT "requiredApplications"
       FROM "core"."application"
      WHERE "universalIdentifier" = $1
        AND "workspaceId" = $2`,
    [applicationUniversalIdentifier, workspaceId],
  );

  return application.requiredApplications;
};
