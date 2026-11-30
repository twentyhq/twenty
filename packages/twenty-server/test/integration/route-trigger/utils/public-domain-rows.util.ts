import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

export const insertPublicDomain = async ({
  domain,
  isValidated,
  applicationId,
  workspaceId = SEED_APPLE_WORKSPACE_ID,
  createdAt = new Date(),
}: {
  domain: string;
  isValidated: boolean;
  applicationId: string;
  workspaceId?: string;
  createdAt?: Date;
}): Promise<string> => {
  const [{ id }] = await globalThis.testDataSource.query(
    `INSERT INTO core."publicDomain"
       (domain, "isValidated", "applicationId", "workspaceId", "createdAt")
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [domain, isValidated, applicationId, workspaceId, createdAt],
  );

  return id;
};

export const deletePublicDomains = (domains: string[]) =>
  globalThis.testDataSource.query(
    `DELETE FROM core."publicDomain" WHERE domain = ANY($1)`,
    [domains],
  );
