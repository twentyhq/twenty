export const findStoredApplicationAllowedOutboundHosts = async ({
  applicationUniversalIdentifier,
  workspaceId,
}: {
  applicationUniversalIdentifier: string;
  workspaceId: string;
}): Promise<string[] | null> => {
  const [application] = await global.testDataSource.query(
    `SELECT "allowedOutboundHosts"
       FROM "core"."application"
      WHERE "universalIdentifier" = $1
        AND "workspaceId" = $2`,
    [applicationUniversalIdentifier, workspaceId],
  );

  return application.allowedOutboundHosts;
};
