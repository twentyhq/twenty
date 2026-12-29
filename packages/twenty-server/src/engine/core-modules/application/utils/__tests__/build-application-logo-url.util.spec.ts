import { MARKETPLACE_CONNECT_LISTINGS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-connect-listings.constant';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { buildApplicationLogoUrl } from 'src/engine/core-modules/application/utils/build-application-logo-url.util';

const URLS = {
  workspaceId: 'workspace-id',
  serverUrl: 'https://api.acme.dev',
  frontBaseUrl: 'https://app.acme.dev',
};

const UNLISTED_APPLICATION = {
  id: 'application-id',
  logo: null,
  universalIdentifier: '00000000-0000-0000-0000-000000000000',
};

describe('buildApplicationLogoUrl', () => {
  it('should serve the logo bundled with the application', () => {
    expect(
      buildApplicationLogoUrl({
        ...URLS,
        applicationRegistration: null,
        application: {
          id: 'application-id',
          logo: 'public/logo.svg',
          universalIdentifier:
            MARKETPLACE_CONNECT_LISTINGS[0].universalIdentifier,
        },
      }),
    ).toBe(
      'https://api.acme.dev/public-assets/workspace-id/application-id/public/logo.svg',
    );
  });

  it('should fall back to the store card logo when nothing is bundled', () => {
    const [connectListing] = MARKETPLACE_CONNECT_LISTINGS;

    expect(
      buildApplicationLogoUrl({
        ...URLS,
        applicationRegistration: null,
        application: {
          id: 'application-id',
          logo: null,
          universalIdentifier: connectListing.universalIdentifier,
        },
      }),
    ).toBe(new URL(connectListing.logoPath, URLS.frontBaseUrl).toString());
  });

  it('should fall back to the logo of the OAuth client for an application registered under its own identifier', () => {
    expect(
      buildApplicationLogoUrl({
        ...URLS,
        application: UNLISTED_APPLICATION,
        applicationRegistration: {
          universalIdentifier: UNLISTED_APPLICATION.universalIdentifier,
          sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
          ownerWorkspaceId: null,
          createdByUserId: null,
          oAuthClientSecretHash: null,
          oAuthClientId: 'https://chatgpt.com/oauth/client.json',
          oAuthRedirectUris: [],
        },
      }),
    ).toBe('https://app.acme.dev/images/oauth-clients/chatgpt.webp');
  });

  it('should return null for an unlisted application without a logo', () => {
    expect(
      buildApplicationLogoUrl({
        ...URLS,
        applicationRegistration: null,
        application: UNLISTED_APPLICATION,
      }),
    ).toBeNull();
  });
});
