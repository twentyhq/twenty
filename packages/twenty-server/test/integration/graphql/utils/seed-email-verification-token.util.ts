import { createHash, randomUUID } from 'node:crypto';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

export const seedEmailVerificationToken = async (
  email: string,
): Promise<string> => {
  const emailVerificationToken = randomUUID();

  await testDataSource.query(
    `INSERT INTO core."appToken" ("userId", "type", "value", "expiresAt", "context")
     SELECT id, $2, $3, $4, $5::jsonb FROM core."user" WHERE email = $1`,
    [
      email,
      AppTokenType.EmailVerificationToken,
      createHash('sha256').update(emailVerificationToken).digest('hex'),
      new Date(Date.now() + ONE_HOUR_IN_MS).toISOString(),
      JSON.stringify({ email }),
    ],
  );

  return emailVerificationToken;
};
