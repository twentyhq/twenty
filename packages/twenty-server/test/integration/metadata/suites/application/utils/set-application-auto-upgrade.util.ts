import { updateApplication } from 'test/integration/metadata/suites/application/utils/update-application.util';

export const setApplicationAutoUpgrade = async ({
  universalIdentifier,
  workspaceId,
  autoUpgrade,
  token,
}: {
  universalIdentifier: string;
  workspaceId: string;
  autoUpgrade: boolean;
  token: string;
}) => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT id FROM core."application" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
    [universalIdentifier, workspaceId],
  );
  const { errors } = await updateApplication({
    input: { id: application.id, autoUpgrade },
    token,
    expectToFail: false,
  });

  expect(errors).toBeUndefined();
};
