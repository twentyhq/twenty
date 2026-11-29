import {
  type LocalOidcIssuer,
  startLocalOidcIssuer,
} from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';

// Starts the local issuer and lets the server reach it; close() undoes both
export const openLocalOidcIssuer = async (): Promise<LocalOidcIssuer> => {
  const localOidcIssuer = await startLocalOidcIssuer();

  try {
    // The SSRF guard otherwise refuses the issuer's loopback address
    await updateConfigVariable({
      input: {
        key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS',
        value: [localOidcIssuer.host],
      },
    });
  } catch (error) {
    await localOidcIssuer.close();

    throw error;
  }

  return {
    ...localOidcIssuer,
    close: async () => {
      try {
        await updateConfigVariable({
          input: { key: 'OUTBOUND_HTTP_ALLOWED_INTERNAL_HOSTS', value: [] },
        });
      } finally {
        await localOidcIssuer.close();
      }
    },
  };
};
