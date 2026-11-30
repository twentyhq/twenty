import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setApplicationPrimaryPublicDomain } from 'test/integration/metadata/suites/public-domain/utils/set-application-primary-public-domain.util';
import {
  deletePublicDomains,
  insertPublicDomain,
} from 'test/integration/route-trigger/utils/public-domain-rows.util';
import { requestFunctionsUrl } from 'test/integration/route-trigger/utils/request-functions-url.util';
import { setupEchoFunctionsUrlApplication } from 'test/integration/route-trigger/utils/setup-echo-functions-url-application.util';
import { v4 as uuidv4 } from 'uuid';

describe('Application primary public domain should succeed', () => {
  it('makes TWENTY_FUNCTIONS_URL and functionsBaseUrl follow the chosen public domain', async () => {
    const olderPublicDomain = `older-${uuidv4()}.example.com`;
    const newerPublicDomain = `newer-${uuidv4()}.example.com`;
    const { path, applicationId, applicationUniversalIdentifier } =
      await setupEchoFunctionsUrlApplication({
        name: 'Primary Public Domain App',
      });

    try {
      await insertPublicDomain({
        domain: olderPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const newerPublicDomainId = await insertPublicDomain({
        domain: newerPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      expect(await requestFunctionsUrl(path)).toBe(
        `https://${olderPublicDomain}`,
      );

      const { data } = await setApplicationPrimaryPublicDomain({
        expectToFail: false,
        input: { applicationId, publicDomainId: newerPublicDomainId },
      });

      expect(data.setApplicationPrimaryPublicDomain).toEqual({
        id: newerPublicDomainId,
        domain: newerPublicDomain,
      });
      expect(await requestFunctionsUrl(path)).toBe(
        `https://${newerPublicDomain}`,
      );

      const { data: applicationData } = await findOneApplication({
        expectToFail: false,
        input: { id: applicationId },
        gqlFields: `
          functionsBaseUrl
          primaryPublicDomainId
        `,
      });

      expect(applicationData.findOneApplication).toEqual({
        functionsBaseUrl: `https://${newerPublicDomain}`,
        primaryPublicDomainId: newerPublicDomainId,
      });
    } finally {
      await deletePublicDomains([olderPublicDomain, newerPublicDomain]);
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  }, 60000);
});
