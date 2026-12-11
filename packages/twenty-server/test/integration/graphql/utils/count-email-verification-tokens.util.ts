import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';

export const countEmailVerificationTokens = async (
  email: string,
): Promise<number> => {
  const [{ count }] = await testDataSource.query(
    `SELECT count(*)::int AS count FROM core."appToken" "appToken"
     JOIN core."user" "user" ON "user".id = "appToken"."userId"
     WHERE "user".email = $1 AND "appToken".type = $2`,
    [email, AppTokenType.EmailVerificationToken],
  );

  return count;
};
