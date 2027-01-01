import { isOAuthApplicationUnreachable } from 'src/database/commands/oauth-application-cleanup/utils/is-oauth-application-unreachable.util';

const REFRESH_TOKEN_CUTOFF = new Date('2026-10-01T00:00:00Z');
const BEFORE_CUTOFF = new Date('2026-09-30T00:00:00Z');
const AFTER_CUTOFF = new Date('2026-10-02T00:00:00Z');

const isUnreachable = ({
  authorizations,
  applicationCreatedAt = BEFORE_CUTOFF,
}: {
  authorizations: { lastUsedAt: Date; revokedAt: Date | null }[];
  applicationCreatedAt?: Date;
}) =>
  isOAuthApplicationUnreachable({
    applicationCreatedAt,
    authorizations,
    refreshTokenCutoff: REFRESH_TOKEN_CUTOFF,
  });

describe('isOAuthApplicationUnreachable', () => {
  it('is true when every authorization is revoked or too old to refresh', () => {
    expect(
      isUnreachable({
        authorizations: [
          { lastUsedAt: BEFORE_CUTOFF, revokedAt: null },
          { lastUsedAt: AFTER_CUTOFF, revokedAt: AFTER_CUTOFF },
        ],
      }),
    ).toBe(true);
  });

  it('is false as soon as one member can still refresh', () => {
    expect(
      isUnreachable({
        authorizations: [
          { lastUsedAt: BEFORE_CUTOFF, revokedAt: null },
          { lastUsedAt: AFTER_CUTOFF, revokedAt: null },
        ],
      }),
    ).toBe(false);
  });

  it('is true without any authorization, except for a recent application', () => {
    expect(isUnreachable({ authorizations: [] })).toBe(true);
    expect(
      isUnreachable({ authorizations: [], applicationCreatedAt: AFTER_CUTOFF }),
    ).toBe(false);
  });
});
