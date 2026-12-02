import { isDefined } from 'twenty-shared/utils';

import { type AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';

export const insertAppToken = async ({
  value,
  type,
  userId,
  workspaceId,
  expiresAt,
  context,
}: {
  value: string;
  type: AppTokenType;
  userId: string;
  workspaceId: string;
  expiresAt: Date;
  context?: Record<string, string>;
}): Promise<string> => {
  const [appToken] = await global.testDataSource.query(
    `INSERT INTO core."appToken"
      (value, type, "userId", "workspaceId", "expiresAt", context)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      value,
      type,
      userId,
      workspaceId,
      expiresAt,
      isDefined(context) ? JSON.stringify(context) : null,
    ],
  );

  return appToken.id;
};
