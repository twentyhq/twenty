import { randomUUID } from 'node:crypto';

import { buildAppleWorkspaceOrigin } from 'test/integration/graphql/utils/build-apple-workspace-origin.util';
import { countAppleWorkspaceMemberships } from 'test/integration/graphql/utils/count-apple-workspace-memberships.util';
import { deleteUser } from 'test/integration/graphql/utils/delete-user.util';
import { getLoginTokenFromCredentialsQueryFactory } from 'test/integration/graphql/utils/get-login-token-from-credentials.query-factory.util';
import {
  deleteWorkspaceInvitationsByEmail,
  findWorkspaceInvitationsByEmail,
  seedWorkspaceInvitation,
} from 'test/integration/graphql/utils/seed-workspace-invitation.util';
import { setEmailVerificationRequired } from 'test/integration/graphql/utils/set-email-verification-required.util';
import { signInOperationFactory } from 'test/integration/graphql/utils/sign-in-operation-factory.util';
import { signUp } from 'test/integration/graphql/utils/sign-up.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { AppTokenType } from 'src/engine/core-modules/app-token/app-token.entity';

const PASSWORD = 'Unverified-sign-in-1';
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

const findEmailVerificationTokens = (
  email: string,
): Promise<{ id: string; expiresAt: string }[]> =>
  testDataSource.query(
    `SELECT "appToken".id, "appToken"."expiresAt" FROM core."appToken" "appToken"
     JOIN core."user" "user" ON "user".id = "appToken"."userId"
     WHERE "user".email = $1 AND "appToken".type = $2`,
    [email, AppTokenType.EmailVerificationToken],
  );

const expireEmailVerificationTokens = (email: string) =>
  testDataSource.query(
    `UPDATE core."appToken"
     SET "createdAt" = now() - interval '2 hours', "expiresAt" = now() - interval '1 hour'
     WHERE type = $2 AND "userId" = (SELECT id FROM core."user" WHERE email = $1)`,
    [email, AppTokenType.EmailVerificationToken],
  );

const signInOnRootDomain = (email: string, password: string) =>
  makeMetadataApiRequest(
    signInOperationFactory({ email, password }),
    undefined,
  );

const signInOnAppleWorkspace = (email: string, password: string) =>
  makeMetadataApiRequest(
    getLoginTokenFromCredentialsQueryFactory({
      email,
      password,
      origin: buildAppleWorkspaceOrigin(),
    }),
    null,
  );

describe('Signing in with an unverified email should send a fresh verification email', () => {
  let email: string;
  let userAccessToken: string;

  beforeAll(() => setEmailVerificationRequired(true));

  afterAll(() => setEmailVerificationRequired(false));

  beforeEach(async () => {
    email = `unverified-sign-in-${randomUUID()}@example.com`;

    const { data } = await signUp({
      input: { email, password: PASSWORD },
      expectToFail: false,
    });

    userAccessToken = data.signUp.tokens.accessOrWorkspaceAgnosticToken.token;
  });

  afterEach(async () => {
    await deleteWorkspaceInvitationsByEmail({ email });
    await deleteUser({ accessToken: userAccessToken, expectToFail: false });
  });

  it('on the root domain once the previous link has expired', async () => {
    await expireEmailVerificationTokens(email);

    const [expiredToken] = await findEmailVerificationTokens(email);

    const response = await signInOnRootDomain(email, PASSWORD);

    expect(response.body.errors[0].extensions.subCode).toBe(
      'EMAIL_NOT_VERIFIED',
    );

    const tokens = await findEmailVerificationTokens(email);

    expect(tokens).toHaveLength(1);
    expect(tokens[0].id).not.toBe(expiredToken.id);
    expect(new Date(tokens[0].expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('on a workspace the address is invited to once the previous link has expired', async () => {
    await seedWorkspaceInvitation({
      email,
      value: `unverified-sign-in-token-${randomUUID()}`,
      expiresAt: new Date(Date.now() + ONE_HOUR_IN_MS),
    });
    await expireEmailVerificationTokens(email);

    const [expiredToken] = await findEmailVerificationTokens(email);

    const response = await signInOnAppleWorkspace(email, PASSWORD);

    expect(response.body.errors[0].extensions.subCode).toBe(
      'EMAIL_NOT_VERIFIED',
    );

    const tokens = await findEmailVerificationTokens(email);

    expect(tokens).toHaveLength(1);
    expect(tokens[0].id).not.toBe(expiredToken.id);
    expect(new Date(tokens[0].expiresAt).getTime()).toBeGreaterThan(Date.now());
    expect(await findWorkspaceInvitationsByEmail({ email })).toHaveLength(1);
    expect(await countAppleWorkspaceMemberships(email)).toBe(0);
  });

  it('but not on a wrong password', async () => {
    await expireEmailVerificationTokens(email);

    const [expiredToken] = await findEmailVerificationTokens(email);

    const response = await signInOnRootDomain(email, 'wrong-password');

    expect(response.body.errors[0].message).toBe('Wrong password');
    expect(await findEmailVerificationTokens(email)).toEqual([expiredToken]);
  });

  it('but not while the previous email is recent', async () => {
    const [recentToken] = await findEmailVerificationTokens(email);

    const response = await signInOnRootDomain(email, PASSWORD);

    expect(response.body.errors[0].extensions.subCode).toBe(
      'EMAIL_NOT_VERIFIED',
    );
    expect(await findEmailVerificationTokens(email)).toEqual([recentToken]);
  });
});
