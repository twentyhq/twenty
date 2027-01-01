import { isDuplicableOAuthApplication } from 'src/database/commands/oauth-application-cleanup/utils/is-duplicable-oauth-application.util';
import { MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-connect-listing-universal-identifiers.constant';
import { type VerifiableOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/types/verifiable-oauth-client-registration.type';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';

const SELF_REGISTERED_IDENTIFIER = '7a1f1a3e-6a0e-4a39-9d59-0f3a3f1c2b01';

const SELF_REGISTERED = {
  universalIdentifier: SELF_REGISTERED_IDENTIFIER,
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
  ownerWorkspaceId: null,
  createdByUserId: null,
  oAuthClientSecretHash: null,
  oAuthClientId: '5d0c4c0e-52f7-4bb0-8f39-6f1f1f0b7a11',
};

const isDuplicable = ({
  registration = {},
  application = {},
}: {
  registration?: Partial<VerifiableOAuthClientRegistration>;
  application?: Partial<
    Pick<ApplicationEntity, 'sourceType' | 'universalIdentifier'>
  >;
} = {}) => {
  const applicationRegistration = { ...SELF_REGISTERED, ...registration };

  return isDuplicableOAuthApplication({
    application: {
      universalIdentifier: applicationRegistration.universalIdentifier,
      sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
      ...application,
    },
    applicationRegistration,
  });
};

describe('isDuplicableOAuthApplication', () => {
  it('accepts the application of a client that registered itself', () => {
    expect(isDuplicable()).toBe(true);
  });

  it.each([
    ['is owned by a workspace', { ownerWorkspaceId: 'workspace-id' }],
    ['was created by a user', { createdByUserId: 'user-id' }],
    ['has a secret', { oAuthClientSecretHash: 'hash' }],
    ['ships code', { sourceType: ApplicationRegistrationSourceType.NPM }],
    ['is known by a URL', { oAuthClientId: 'https://example.com/client.json' }],
    [
      'belongs to a store card',
      {
        universalIdentifier:
          MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
      },
    ],
  ])('rejects an application whose registration %s', (_, registration) => {
    expect(isDuplicable({ registration })).toBe(false);
  });

  it('rejects an installed application that ships code', () => {
    expect(
      isDuplicable({
        application: { sourceType: ApplicationRegistrationSourceType.NPM },
      }),
    ).toBe(false);
  });

  it('rejects an application without a registration', () => {
    expect(
      isDuplicableOAuthApplication({
        application: SELF_REGISTERED,
        applicationRegistration: null,
      }),
    ).toBe(false);
  });

  it('accepts an extra application beside the one with the identity of a store card', () => {
    expect(
      isDuplicable({
        registration: {
          universalIdentifier:
            MARKETPLACE_CONNECT_LISTING_UNIVERSAL_IDENTIFIERS.CLAUDE,
        },
        application: { universalIdentifier: SELF_REGISTERED_IDENTIFIER },
      }),
    ).toBe(true);
  });
});
