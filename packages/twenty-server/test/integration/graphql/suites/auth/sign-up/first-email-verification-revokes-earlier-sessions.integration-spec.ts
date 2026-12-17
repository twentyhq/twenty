import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { seedEmailVerificationToken } from 'test/integration/graphql/utils/seed-email-verification-token.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { isDefined } from 'twenty-shared/utils';

import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';

const PASSWORD = 'First-verification-1';

const findSessionsByEmail = (
  email: string,
): Promise<{ revokedAt: Date | null; revokedReason: string | null }[]> =>
  global.testDataSource.query(
    `SELECT "userSession"."revokedAt", "userSession"."revokedReason"
     FROM core."userSession" "userSession"
     JOIN core."user" "user" ON "user".id = "userSession"."userId"
     WHERE "user".email = $1
     ORDER BY "userSession"."createdAt" ASC`,
    [email],
  );

const verifyEmailAndGetWorkspaceAgnosticToken = ({
  email,
  emailVerificationToken,
}: {
  email: string;
  emailVerificationToken: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation VerifyEmailAndGetWorkspaceAgnosticToken(
          $email: String!
          $emailVerificationToken: String!
        ) {
          verifyEmailAndGetWorkspaceAgnosticToken(
            email: $email
            emailVerificationToken: $emailVerificationToken
          ) {
            tokens {
              accessOrWorkspaceAgnosticToken {
                token
              }
            }
          }
        }
      `,
      variables: { email, emailVerificationToken },
    },
    null,
  );

describe('First email verification of a password account', () => {
  let email: string;
  let accessToken: string | undefined;

  beforeEach(() => {
    email = `first-email-verification-${randomUUID()}@example.com`;
  });

  afterEach(async () => {
    if (isDefined(accessToken)) {
      await deleteUser({ accessToken, expectToFail: false });

      accessToken = undefined;
    }
  });

  it('should revoke the sessions opened before the email was verified', async () => {
    const { errors: signUpErrors } = await signUp({
      input: { email, password: PASSWORD },
      expectToFail: false,
    });

    expect(signUpErrors).toBeUndefined();

    const sessionsBeforeVerification = await findSessionsByEmail(email);

    expect(sessionsBeforeVerification.length).toBeGreaterThan(0);
    expect(
      sessionsBeforeVerification.every(({ revokedAt }) => revokedAt === null),
    ).toBe(true);

    const verifyResponse = await verifyEmailAndGetWorkspaceAgnosticToken({
      email,
      emailVerificationToken: await seedEmailVerificationToken(email),
    });

    expect(verifyResponse.body.errors).toBeUndefined();

    accessToken =
      verifyResponse.body.data.verifyEmailAndGetWorkspaceAgnosticToken.tokens
        .accessOrWorkspaceAgnosticToken.token;

    const sessionsAfterVerification = await findSessionsByEmail(email);
    const earlierSessions = sessionsAfterVerification.slice(
      0,
      sessionsBeforeVerification.length,
    );

    expect(earlierSessions.map(({ revokedReason }) => revokedReason)).toEqual(
      earlierSessions.map(() => UserSessionRevokedReason.EmailVerified),
    );
    expect(
      sessionsAfterVerification
        .slice(sessionsBeforeVerification.length)
        .some(({ revokedAt }) => revokedAt === null),
    ).toBe(true);
  });
});
