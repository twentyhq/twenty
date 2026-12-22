import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { deletePublicDomain } from 'test/integration/metadata/suites/public-domain/utils/delete-public-domain.util';
import { mockCustomHostnameDeletion } from 'test/integration/metadata/suites/public-domain/utils/mock-custom-hostname-deletion.util';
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

  it('unsets the primary public domain when it is deleted', async () => {
    const olderPublicDomain = `older-${uuidv4()}.example.com`;
    const primaryPublicDomain = `primary-${uuidv4()}.example.com`;
    const { path, applicationId, applicationUniversalIdentifier } =
      await setupEchoFunctionsUrlApplication({
        name: 'Deleted Primary Public Domain App',
      });
    const customHostnameDeletion = mockCustomHostnameDeletion();

    try {
      await insertPublicDomain({
        domain: olderPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const primaryPublicDomainId = await insertPublicDomain({
        domain: primaryPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      await setApplicationPrimaryPublicDomain({
        expectToFail: false,
        input: { applicationId, publicDomainId: primaryPublicDomainId },
      });
      await deletePublicDomain({
        expectToFail: false,
        input: { domain: primaryPublicDomain },
      });

      const { data } = await findOneApplication({
        expectToFail: false,
        input: { id: applicationId },
        gqlFields: `
          functionsBaseUrl
          primaryPublicDomainId
        `,
      });

      expect(data.findOneApplication).toEqual({
        functionsBaseUrl: `https://${olderPublicDomain}`,
        primaryPublicDomainId: null,
      });
      expect(await requestFunctionsUrl(path)).toBe(
        `https://${olderPublicDomain}`,
      );
    } finally {
      customHostnameDeletion.mockRestore();
      await deletePublicDomains([olderPublicDomain, primaryPublicDomain]);
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  }, 60000);

  it('keeps the primary public domain when another domain is deleted', async () => {
    const deletedPublicDomain = `deleted-${uuidv4()}.example.com`;
    const primaryPublicDomain = `primary-${uuidv4()}.example.com`;
    const { path, applicationId, applicationUniversalIdentifier } =
      await setupEchoFunctionsUrlApplication({
        name: 'Kept Primary Public Domain App',
      });
    const customHostnameDeletion = mockCustomHostnameDeletion();

    try {
      await insertPublicDomain({
        domain: deletedPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      const primaryPublicDomainId = await insertPublicDomain({
        domain: primaryPublicDomain,
        isValidated: true,
        applicationId,
        createdAt: new Date('2026-02-01T00:00:00.000Z'),
      });

      await setApplicationPrimaryPublicDomain({
        expectToFail: false,
        input: { applicationId, publicDomainId: primaryPublicDomainId },
      });
      await deletePublicDomain({
        expectToFail: false,
        input: { domain: deletedPublicDomain },
      });

      const { data } = await findOneApplication({
        expectToFail: false,
        input: { id: applicationId },
        gqlFields: `
          functionsBaseUrl
          primaryPublicDomainId
        `,
      });

      expect(data.findOneApplication).toEqual({
        functionsBaseUrl: `https://${primaryPublicDomain}`,
        primaryPublicDomainId,
      });
      expect(await requestFunctionsUrl(path)).toBe(
        `https://${primaryPublicDomain}`,
      );
    } finally {
      customHostnameDeletion.mockRestore();
      await deletePublicDomains([deletedPublicDomain, primaryPublicDomain]);
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  }, 60000);
});
