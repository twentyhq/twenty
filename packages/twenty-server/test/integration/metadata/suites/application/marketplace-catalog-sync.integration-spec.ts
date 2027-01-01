import crypto from 'crypto';

import { gql } from 'graphql-tag';
import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildNpmRegistryPackage } from 'test/integration/metadata/suites/application/utils/build-npm-registry-package.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { computeNpmIntegrity } from 'test/integration/metadata/suites/application/utils/compute-npm-integrity.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { findApplicationRegistrationByUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-application-registration-by-universal-identifier.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { stubNpmRegistry } from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { syncMarketplaceCatalogFromRegistryPackage } from 'test/integration/metadata/suites/application/utils/sync-marketplace-catalog-from-registry-package.util';
import { upsertApplicationRegistrationFromCatalog } from 'test/integration/metadata/suites/application/utils/upsert-application-registration-from-catalog.util';
import { makeAdminPanelApiRequest } from 'test/integration/twenty-config/utils/make-admin-panel-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type DataSource } from 'typeorm';

import { MARKETPLACE_FEATURED_APPLICATIONS } from 'src/engine/core-modules/application/application-marketplace/constants/marketplace-featured-applications.constant';
import { type ApplicationRegistrationVersionService } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.service';
import { type ApplicationPackageFetcherService } from 'src/engine/core-modules/application/application-package/application-package-fetcher.service';
import { type ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { type ApplicationRegistrationService } from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_WORKSPACE_ID = SEED_APPLE_WORKSPACE_ID;

const MARKETPLACE_QUERY = `
  query {
    findManyMarketplaceApps {
      id
      name
      description
      author
      sourcePackage
      categories
      logoUrl
      isListed
    }
  }
`;

const PUBLIC_MARKETPLACE_QUERY = `
  query {
    publicMarketplaceApps {
      id
      isListed
    }
  }
`;

const INSTALL_MUTATION = `
  mutation InstallApplication($universalIdentifier: String!) {
    installApplication(universalIdentifier: $universalIdentifier) {
      id
    }
  }
`;

describe('Marketplace Catalog Sync (integration)', () => {
  const baseUrl = `http://localhost:${APP_PORT}`;

  let ds: DataSource;
  const createdRegistrationIds: string[] = [];

  beforeAll(() => {
    jest.useRealTimers();
    ds = global.testDataSource;
  });

  afterAll(async () => {
    for (const id of createdRegistrationIds) {
      await ds.query(
        `DELETE FROM core."applicationRegistration" WHERE id = $1`,
        [id],
      );
    }
    jest.useFakeTimers();
  });

  const gqlRequest = (query: string, variables?: Record<string, unknown>) =>
    request(baseUrl)
      .post('/metadata')
      .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
      .send({ query, variables });

  const insertCatalogRegistration = async (
    params: Parameters<typeof insertCatalogApplicationRegistration>[0],
  ): Promise<string> => {
    const id = await insertCatalogApplicationRegistration(params);

    createdRegistrationIds.push(id);

    return id;
  };

  describe('findManyMarketplaceApps', () => {
    const npmUid = crypto.randomUUID();
    const unlistedNpmUid = crypto.randomUUID();
    const tarballUid = crypto.randomUUID();
    const curatedUid = 'a1b2c3d4-0000-0000-0000-000000000001';
    const serverCompatibleUid = crypto.randomUUID();
    const serverIncompatibleUid = crypto.randomUUID();
    const blankServerRangeUid = crypto.randomUUID();
    const nonStringServerRangeUid = crypto.randomUUID();

    // Insert all data before queries so the in-memory cache is populated once
    // with complete data rather than being stale for later tests.
    beforeAll(async () => {
      await insertCatalogRegistration({
        universalIdentifier: npmUid,
        name: 'Test Catalog App',
        sourcePackage: '@test/catalog-app',
      });

      await insertCatalogRegistration({
        universalIdentifier: unlistedNpmUid,
        name: 'Unlisted Catalog App',
        sourcePackage: '@test/unlisted-catalog-app',
        isListed: false,
      });

      const tarballId = crypto.randomUUID();
      const oAuthClientId = crypto.randomUUID();

      await ds.query(
        `INSERT INTO core."applicationRegistration"
          (id, "universalIdentifier", name, "oAuthClientId",
           "oAuthRedirectUris", "oAuthScopes", "workspaceId",
           "sourceType")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          tarballId,
          tarballUid,
          'Tarball Only App',
          oAuthClientId,
          [],
          [],
          TEST_WORKSPACE_ID,
          'tarball',
        ],
      );

      createdRegistrationIds.push(tarballId);

      await insertCatalogRegistration({
        universalIdentifier: curatedUid,
        name: 'Data Enrichment',
        sourcePackage: '@twentyhq/app-data-enrichment',
        manifest: {
          application: {
            category: 'Data',
          },
        },
        category: 'Data',
      });

      await insertCatalogRegistration({
        universalIdentifier: serverCompatibleUid,
        name: 'Server Compatible App',
        sourcePackage: '@test/server-compatible-app',
        manifest: {
          application: { requiredServerVersionRange: '>=1.0.0' },
        },
      });

      await insertCatalogRegistration({
        universalIdentifier: serverIncompatibleUid,
        name: 'Server Incompatible App',
        sourcePackage: '@test/server-incompatible-app',
        manifest: {
          application: { requiredServerVersionRange: '>=999.0.0' },
        },
      });

      await insertCatalogRegistration({
        universalIdentifier: blankServerRangeUid,
        name: 'Blank Server Range App',
        sourcePackage: '@test/blank-server-range-app',
        manifest: {
          application: { requiredServerVersionRange: ' ' },
        },
      });

      await insertCatalogRegistration({
        universalIdentifier: nonStringServerRangeUid,
        name: 'Non String Server Range App',
        sourcePackage: '@test/non-string-server-range-app',
        manifest: {
          application: { requiredServerVersionRange: 2 },
        },
      });
    });

    it('should return npm-sourced registrations from the database', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const apps = res.body.data.findManyMarketplaceApps;

      const testApp = apps.find((app: { id: string }) => app.id === npmUid);

      expect(testApp).toBeDefined();
      expect(testApp.name).toBe('Test Catalog App');
      expect(testApp.sourcePackage).toBe('@test/catalog-app');
    });

    it('should return unlisted npm registrations flagged as unlisted', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const apps = res.body.data.findManyMarketplaceApps;

      expect(
        apps.find((app: { id: string }) => app.id === npmUid),
      ).toMatchObject({ isListed: true });
      expect(
        apps.find((app: { id: string }) => app.id === unlistedNpmUid),
      ).toMatchObject({ isListed: false });
    });

    it('should only return listed registrations publicly', async () => {
      const res = await request(baseUrl)
        .post('/metadata')
        .send({ query: PUBLIC_MARKETPLACE_QUERY })
        .expect(200);
      const appIds = res.body.data.publicMarketplaceApps.map(
        (app: { id: string }) => app.id,
      );

      expect(appIds).toContain(npmUid);
      expect(appIds).not.toContain(unlistedNpmUid);
    });

    it('should not return tarball-sourced registrations', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const apps = res.body.data.findManyMarketplaceApps;

      const tarballApp = apps.find(
        (app: { id: string }) => app.id === tarballUid,
      );

      expect(tarballApp).toBeUndefined();
    });

    it('should enrich curated apps with rich display data', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const apps = res.body.data.findManyMarketplaceApps;

      const curatedApp = apps.find(
        (app: { id: string }) => app.id === curatedUid,
      );

      expect(curatedApp).toBeDefined();
      expect(curatedApp.name).toBe('Data Enrichment');
      expect(curatedApp.categories).toEqual(['Data & enrichment']);
    });

    it('should not list apps whose required server version the server does not satisfy', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const appIds = res.body.data.findManyMarketplaceApps.map(
        (app: { id: string }) => app.id,
      );

      expect(appIds).toContain(serverCompatibleUid);
      expect(appIds).not.toContain(serverIncompatibleUid);
      expect(appIds).not.toContain(blankServerRangeUid);
      expect(appIds).not.toContain(nonStringServerRangeUid);
    });

    it('should list apps that declare no required server version', async () => {
      const res = await gqlRequest(MARKETPLACE_QUERY).expect(200);
      const appIds = res.body.data.findManyMarketplaceApps.map(
        (app: { id: string }) => app.id,
      );

      expect(appIds).toEqual(expect.arrayContaining([npmUid, curatedUid]));
    });
  });

  describe('catalog sync', () => {
    it.each([true, false])(
      'preserves the admin choice isListed=%s',
      async (isListed) => {
        const applicationRegistrationService =
          getAppProviderByClassName<ApplicationRegistrationService>(
            'ApplicationRegistrationService',
          );
        const applicationRegistrationLookupService =
          getAppProviderByClassName<ApplicationRegistrationLookupService>(
            'ApplicationRegistrationLookupService',
          );
        const universalIdentifier = isListed
          ? crypto.randomUUID()
          : MARKETPLACE_FEATURED_APPLICATIONS[0].universalIdentifier;
        const catalogParams = {
          universalIdentifier,
          name: 'Listing catalog sync test',
          sourceType: ApplicationRegistrationSourceType.NPM,
          sourcePackage: isListed
            ? '@test/listing-catalog-sync'
            : MARKETPLACE_FEATURED_APPLICATIONS[0].sourcePackage,
          latestAvailableVersion: '1.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
        };

        expect(
          await applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
            universalIdentifier,
          ),
        ).toBeNull();

        try {
          await applicationRegistrationService.upsertFromCatalog(catalogParams);

          const registration =
            await applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
              universalIdentifier,
            );

          expect(registration).toMatchObject({ isListed: !isListed });

          const updateResponse = await makeAdminPanelApiRequest({
            query: gql`
              mutation UpdateAdminApplicationRegistration(
                $input: AdminUpdateApplicationRegistrationInput!
              ) {
                updateAdminApplicationRegistration(input: $input) {
                  id
                  isListed
                }
              }
            `,
            variables: {
              input: { id: registration?.id, update: { isListed } },
            },
          });

          expect(updateResponse.body.errors).toBeUndefined();
          expect(
            updateResponse.body.data.updateAdminApplicationRegistration,
          ).toMatchObject({ isListed });

          await applicationRegistrationService.upsertFromCatalog(catalogParams);

          const refreshedResponse = await makeAdminPanelApiRequest({
            query: gql`
              query FindOneAdminApplicationRegistration($id: String!) {
                findOneAdminApplicationRegistration(id: $id) {
                  id
                  isListed
                }
              }
            `,
            variables: { id: registration?.id },
          });

          expect(refreshedResponse.body.errors).toBeUndefined();
          expect(
            refreshedResponse.body.data.findOneAdminApplicationRegistration,
          ).toMatchObject({ isListed });
        } finally {
          await ds.query(
            `DELETE FROM core."applicationRegistration" WHERE "universalIdentifier" = $1`,
            [universalIdentifier],
          );
        }
      },
    );
  });

  describe('catalog sync source package pinning', () => {
    const OFFICIAL_APPLICATION = MARKETPLACE_FEATURED_APPLICATIONS[0];

    it('does not let another package overwrite an existing registration', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });

      await upsertApplicationRegistrationFromCatalog({
        universalIdentifier,
        name: 'Squatted App',
        sourceType: ApplicationRegistrationSourceType.NPM,
        sourcePackage: '@test/squatter-app',
        latestAvailableVersion: '9.9.9',
        manifest: buildBaseManifest({
          appId: universalIdentifier,
          roleId: crypto.randomUUID(),
        }),
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
        latestAvailableVersion: '1.0.0',
      });
    });

    it('does not attach a package to a registration created from a local install', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Dev Mode App',
        sourceType: ApplicationRegistrationSourceType.LOCAL,
      });

      await upsertApplicationRegistrationFromCatalog({
        universalIdentifier,
        name: 'Squatted App',
        sourceType: ApplicationRegistrationSourceType.NPM,
        sourcePackage: '@test/squatter-app',
        latestAvailableVersion: '9.9.9',
        manifest: buildBaseManifest({
          appId: universalIdentifier,
          roleId: crypto.randomUUID(),
        }),
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Dev Mode App',
        sourcePackage: null,
        latestAvailableVersion: '1.0.0',
      });
    });

    it('keeps updating an existing registration from its own package', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });

      await upsertApplicationRegistrationFromCatalog({
        universalIdentifier,
        name: 'Pinned App',
        sourceType: ApplicationRegistrationSourceType.NPM,
        sourcePackage: '@test/pinned-app',
        latestAvailableVersion: '2.0.0',
        manifest: buildBaseManifest({
          appId: universalIdentifier,
          roleId: crypto.randomUUID(),
        }),
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        sourcePackage: '@test/pinned-app',
        latestAvailableVersion: '2.0.0',
      });
    });

    it('does not register an official identifier from a non-official package', async () => {
      const { universalIdentifier } = OFFICIAL_APPLICATION;

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toBeNull();

      try {
        await upsertApplicationRegistrationFromCatalog({
          universalIdentifier,
          name: 'Squatted Official App',
          sourceType: ApplicationRegistrationSourceType.NPM,
          sourcePackage: '@test/squatter-app',
          latestAvailableVersion: '1.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
        });

        expect(
          await findApplicationRegistrationByUniversalIdentifier({
            universalIdentifier,
          }),
        ).toBeNull();
      } finally {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier: universalIdentifier,
        });
      }
    });

    it.each([
      {
        variant: 'uppercase',
        transform: (universalIdentifier: string) =>
          universalIdentifier.toUpperCase(),
      },
      {
        variant: 'hyphenless',
        transform: (universalIdentifier: string) =>
          universalIdentifier.replace(/-/g, ''),
      },
    ])(
      'does not register an official identifier spelled $variant from a non-official package',
      async ({ transform }) => {
        const { universalIdentifier } = OFFICIAL_APPLICATION;

        expect(
          await findApplicationRegistrationByUniversalIdentifier({
            universalIdentifier,
          }),
        ).toBeNull();

        try {
          await upsertApplicationRegistrationFromCatalog({
            universalIdentifier: transform(universalIdentifier),
            name: 'Squatted Official App',
            sourceType: ApplicationRegistrationSourceType.NPM,
            sourcePackage: '@test/squatter-app',
            latestAvailableVersion: '1.0.0',
            manifest: buildBaseManifest({
              appId: transform(universalIdentifier),
              roleId: crypto.randomUUID(),
            }),
          });

          expect(
            await findApplicationRegistrationByUniversalIdentifier({
              universalIdentifier,
            }),
          ).toBeNull();
        } finally {
          await cleanupApplicationAndAppRegistration({
            applicationUniversalIdentifier: universalIdentifier,
          });
        }
      },
    );

    it('does not let another package overwrite an existing registration through an uppercase identifier', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });

      await upsertApplicationRegistrationFromCatalog({
        universalIdentifier: universalIdentifier.toUpperCase(),
        name: 'Squatted App',
        sourceType: ApplicationRegistrationSourceType.NPM,
        sourcePackage: '@test/squatter-app',
        latestAvailableVersion: '9.9.9',
        manifest: buildBaseManifest({
          appId: universalIdentifier.toUpperCase(),
          roleId: crypto.randomUUID(),
        }),
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
        latestAvailableVersion: '1.0.0',
      });
    });

    it('lets the official package take back an official identifier registered from another package', async () => {
      const { universalIdentifier, sourcePackage } = OFFICIAL_APPLICATION;

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toBeNull();

      try {
        await insertCatalogApplicationRegistration({
          universalIdentifier,
          name: 'Squatted Official App',
          sourcePackage: '@test/squatter-app',
        });

        await upsertApplicationRegistrationFromCatalog({
          universalIdentifier,
          name: 'Official App',
          sourceType: ApplicationRegistrationSourceType.NPM,
          sourcePackage,
          latestAvailableVersion: '2.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
        });

        expect(
          await findApplicationRegistrationByUniversalIdentifier({
            universalIdentifier,
          }),
        ).toMatchObject({
          name: 'Official App',
          sourcePackage,
          latestAvailableVersion: '2.0.0',
        });
      } finally {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier: universalIdentifier,
        });
      }
    });
  });

  describe('catalog sync versions', () => {
    const SOURCE_PACKAGE = '@test/versioned-app';
    const buildCatalogParams = ({
      universalIdentifier,
      name,
      latestAvailableVersion,
    }: {
      universalIdentifier: string;
      name: string;
      latestAvailableVersion: string | null;
    }) => ({
      universalIdentifier,
      name,
      sourceType: ApplicationRegistrationSourceType.NPM,
      sourcePackage: SOURCE_PACKAGE,
      latestAvailableVersion,
      manifest: buildBaseManifest({
        appId: universalIdentifier,
        roleId: crypto.randomUUID(),
      }),
    });

    it('does not downgrade a registration to an older catalog version', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '2.0.0',
      });

      const registration = await upsertApplicationRegistrationFromCatalog(
        buildCatalogParams({
          universalIdentifier,
          name: 'Older Versioned App',
          latestAvailableVersion: '1.0.0',
        }),
      );

      expect(registration).toBeNull();
      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Versioned App',
        latestAvailableVersion: '2.0.0',
      });
    });

    it('does not erase a known version when the catalog entry has none', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });

      const registration = await upsertApplicationRegistrationFromCatalog(
        buildCatalogParams({
          universalIdentifier,
          name: 'Unversioned App',
          latestAvailableVersion: null,
        }),
      );

      expect(registration).toBeNull();
      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Versioned App',
        latestAvailableVersion: '1.0.0',
      });
    });

    it('refreshes a registration served again on the same version', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });

      const registration = await upsertApplicationRegistrationFromCatalog(
        buildCatalogParams({
          universalIdentifier,
          name: 'Renamed Versioned App',
          latestAvailableVersion: '1.0.0',
        }),
      );

      expect(registration).toMatchObject({
        name: 'Renamed Versioned App',
        latestAvailableVersion: '1.0.0',
      });
      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({
        name: 'Renamed Versioned App',
        latestAvailableVersion: '1.0.0',
      });
    });

    it('records each catalog version once with the registry tarball URL and integrity', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });
      const tarballUrl = `https://registry.example.com/${SOURCE_PACKAGE}/-/versioned-app-2.0.0.tgz`;
      const integrity = computeNpmIntegrity('versioned-app-2.0.0');
      const syncVersionTwo = () =>
        syncMarketplaceCatalogFromRegistryPackage({
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
          tarballUrl,
          integrity,
        });
      const findVersionRows = () =>
        ds.query(
          `SELECT version, "sourceType", "sourcePackage", "tarballUrl", integrity
           FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        );

      await syncVersionTwo();

      const registryLookup = jest.spyOn(
        getAppProviderByClassName<ApplicationPackageFetcherService>(
          'ApplicationPackageFetcherService',
        ),
        'findRegistryArtifact',
      );

      try {
        await syncMarketplaceCatalogFromRegistryPackage({
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
          shouldStubRegistryTarball: false,
        });
        expect(registryLookup).not.toHaveBeenCalled();
      } finally {
        registryLookup.mockRestore();
      }

      expect(await findVersionRows()).toEqual([
        {
          version: '2.0.0',
          sourceType: 'npm',
          sourcePackage: SOURCE_PACKAGE,
          tarballUrl,
          integrity,
        },
      ]);
    });

    it('fills the registry details of a version recorded without them', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });

      await ds.query(
        `INSERT INTO core."applicationRegistrationVersion"
          ("applicationRegistrationId", version, "sourceType", "sourcePackage")
         VALUES ($1, '1.0.0', 'npm', $2)`,
        [registrationId, SOURCE_PACKAGE],
      );

      const tarballUrl = `https://registry.example.com/${SOURCE_PACKAGE}/-/versioned-app-1.0.0.tgz`;

      await syncMarketplaceCatalogFromRegistryPackage({
        packageName: SOURCE_PACKAGE,
        version: '1.0.0',
        manifest: buildBaseManifest({
          appId: universalIdentifier,
          roleId: crypto.randomUUID(),
        }),
        tarballUrl,
      });

      expect(
        await ds.query(
          `SELECT version, "tarballUrl"
           FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        ),
      ).toEqual([
        {
          version: '1.0.0',
          tarballUrl,
        },
      ]);
    });

    it('fills the integrity of a version recorded before integrity was kept', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });
      const tarballUrl = `https://registry.example.com/${SOURCE_PACKAGE}/-/versioned-app-1.0.0.tgz`;
      const integrity = computeNpmIntegrity('versioned-app-1.0.0');

      await ds.query(
        `INSERT INTO core."applicationRegistrationVersion"
          ("applicationRegistrationId", version, "sourceType", "sourcePackage", "tarballUrl")
         VALUES ($1, '1.0.0', 'npm', $2, $3)`,
        [registrationId, SOURCE_PACKAGE, tarballUrl],
      );

      await syncMarketplaceCatalogFromRegistryPackage({
        packageName: SOURCE_PACKAGE,
        version: '1.0.0',
        manifest: buildBaseManifest({
          appId: universalIdentifier,
          roleId: crypto.randomUUID(),
        }),
        tarballUrl,
        integrity,
      });

      expect(
        await ds.query(
          `SELECT version, integrity
           FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        ),
      ).toEqual([{ version: '1.0.0', integrity }]);
    });

    it('leaves a version unrecorded until the registry provides its artifact', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });
      const syncVersionTwo = (tarballUrl: string | null) =>
        syncMarketplaceCatalogFromRegistryPackage({
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifest: buildBaseManifest({
            appId: universalIdentifier,
            roleId: crypto.randomUUID(),
          }),
          tarballUrl,
        });
      const countVersionRows = async (): Promise<number> => {
        const [{ count }] = await ds.query(
          `SELECT count(*)::int AS count FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        );

        return count;
      };

      await syncVersionTwo(null);

      expect(await countVersionRows()).toBe(0);
      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({ latestAvailableVersion: '2.0.0' });

      await syncVersionTwo(
        `https://registry.example.com/${SOURCE_PACKAGE}/-/versioned-app-2.0.0.tgz`,
      );

      expect(await countVersionRows()).toBe(1);
    });

    it('leaves a version unrecorded when the registry metadata describes another package', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });
      const registryBaseUrl = getAppProviderByClassName<TwentyConfigService>(
        'TwentyConfigService',
      )
        .get('APP_REGISTRY_URL')
        .replace(/\/$/, '');
      const manifest = buildBaseManifest({
        appId: universalIdentifier,
        roleId: crypto.randomUUID(),
      });
      const registryStub = stubNpmRegistry(
        await buildNpmRegistryPackage({
          registryBaseUrl,
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifestJson: JSON.stringify(manifest),
          metadataName: '@test/substitute-app',
        }),
      );

      try {
        await syncMarketplaceCatalogFromRegistryPackage({
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifest,
          shouldStubRegistryTarball: false,
        });
      } finally {
        registryStub.restore();
      }

      expect(registryStub.requestedUrls).toEqual([
        `${registryBaseUrl}/${encodeURIComponent(SOURCE_PACKAGE)}/2.0.0`,
      ]);
      expect(
        await ds.query(
          `SELECT id FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        ),
      ).toEqual([]);
    });

    it('leaves a version unrecorded when the registry metadata describes another version', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: '1.0.0',
      });
      const registryBaseUrl = getAppProviderByClassName<TwentyConfigService>(
        'TwentyConfigService',
      )
        .get('APP_REGISTRY_URL')
        .replace(/\/$/, '');
      const manifest = buildBaseManifest({
        appId: universalIdentifier,
        roleId: crypto.randomUUID(),
      });
      const registryStub = stubNpmRegistry(
        await buildNpmRegistryPackage({
          registryBaseUrl,
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifestJson: JSON.stringify(manifest),
          metadataVersion: '9.9.9',
        }),
      );

      try {
        await syncMarketplaceCatalogFromRegistryPackage({
          packageName: SOURCE_PACKAGE,
          version: '2.0.0',
          manifest,
          shouldStubRegistryTarball: false,
        });
      } finally {
        registryStub.restore();
      }

      expect(
        await ds.query(
          `SELECT id FROM core."applicationRegistrationVersion"
           WHERE "applicationRegistrationId" = $1`,
          [registrationId],
        ),
      ).toEqual([]);
    });

    it('sets the version on a registration that has none', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Versioned App',
        sourcePackage: SOURCE_PACKAGE,
        latestAvailableVersion: null,
      });

      await upsertApplicationRegistrationFromCatalog(
        buildCatalogParams({
          universalIdentifier,
          name: 'Versioned App',
          latestAvailableVersion: '1.0.0',
        }),
      );

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({ latestAvailableVersion: '1.0.0' });
    });
  });

  describe('catalog sync assets', () => {
    // 1x1 transparent PNG, so file type detection accepts the asset
    const LOGO_PNG = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    );

    const buildManifestWithLogo = (universalIdentifier: string) => {
      const manifest = buildBaseManifest({
        appId: universalIdentifier,
        roleId: crypto.randomUUID(),
      });

      manifest.application.logo = 'public/logo.png';

      return manifest;
    };

    it('does not store assets from another package on an existing registration', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });

      await syncMarketplaceCatalogFromRegistryPackage({
        packageName: '@test/squatter-app',
        version: '2.0.0',
        manifest: buildManifestWithLogo(universalIdentifier),
        asset: LOGO_PNG,
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({ logoFileId: null });
    });

    it('stores assets and retries the version when version recording fails', async () => {
      const universalIdentifier = crypto.randomUUID();
      const registrationId = await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });
      const recordVersion = jest
        .spyOn(
          getAppProviderByClassName<ApplicationRegistrationVersionService>(
            'ApplicationRegistrationVersionService',
          ),
          'createApplicationRegistrationVersion',
        )
        .mockRejectedValueOnce(new Error('version insert failed'));
      const sync = () =>
        syncMarketplaceCatalogFromRegistryPackage({
          packageName: '@test/pinned-app',
          version: '2.0.0',
          manifest: buildManifestWithLogo(universalIdentifier),
          asset: LOGO_PNG,
          tarballUrl: 'https://registry.example.com/pinned-app-2.0.0.tgz',
        });

      try {
        await sync();
        expect(
          await findApplicationRegistrationByUniversalIdentifier({
            universalIdentifier,
          }),
        ).toMatchObject({ logoFileId: expect.any(String) });
        expect(
          await ds.query(
            'SELECT id FROM core."applicationRegistrationVersion" WHERE "applicationRegistrationId" = $1',
            [registrationId],
          ),
        ).toHaveLength(0);

        await sync();
        expect(
          await ds.query(
            'SELECT version FROM core."applicationRegistrationVersion" WHERE "applicationRegistrationId" = $1',
            [registrationId],
          ),
        ).toEqual([{ version: '2.0.0' }]);
      } finally {
        recordVersion.mockRestore();
      }
    });

    it('stores assets from the package the registration is bound to', async () => {
      const universalIdentifier = crypto.randomUUID();

      await insertCatalogRegistration({
        universalIdentifier,
        name: 'Pinned App',
        sourcePackage: '@test/pinned-app',
      });

      await syncMarketplaceCatalogFromRegistryPackage({
        packageName: '@test/pinned-app',
        version: '2.0.0',
        manifest: buildManifestWithLogo(universalIdentifier),
        asset: LOGO_PNG,
      });

      expect(
        await findApplicationRegistrationByUniversalIdentifier({
          universalIdentifier,
        }),
      ).toMatchObject({ logoFileId: expect.any(String) });
    });
  });

  describe('installApplication', () => {
    it('should fail if registration does not exist', async () => {
      const res = await gqlRequest(INSTALL_MUTATION, {
        universalIdentifier: crypto.randomUUID(),
      }).expect(200);

      expect(res.body.errors).toBeDefined();
      expect(res.body.errors[0].message).toContain(
        'No application registration found',
      );
    });

    it('should install a tarball app and return the application id', async () => {
      const universalIdentifier = crypto.randomUUID();
      const roleId = crypto.randomUUID();

      const manifest = JSON.stringify({
        application: {
          universalIdentifier,
          displayName: 'Install Test App',
          description: 'App for testing installApplication',
          icon: 'IconTestPipe',
          defaultRoleUniversalIdentifier: roleId,
          applicationVariables: {},
          packageJsonChecksum: null,
          yarnLockChecksum: null,
        },
        roles: [
          {
            universalIdentifier: roleId,
            label: 'Default Role',
            description: 'Default role',
          },
        ],
        skills: [],
        agents: [],
        objects: [],
        fields: [],
        logicFunctions: [],
        frontComponents: [],
        publicAssets: [],
        views: [],
        navigationMenuItems: [],
        pageLayouts: [],
        pageLayoutTabs: [],
        pageLayoutWidgets: [],
        commandMenuItems: [],
      });

      const packageJson = JSON.stringify({
        name: 'test-install-app',
        version: '1.0.0',
      });

      const tarballBuffer = await createAppTarball({
        'manifest.json': manifest,
        'package.json': packageJson,
      });

      const UPLOAD_MUTATION = `
        mutation UploadAppTarball($file: Upload!, $universalIdentifier: String) {
          uploadAppTarball(file: $file, universalIdentifier: $universalIdentifier) {
            id
            universalIdentifier
            name
          }
        }
      `;

      const uploadRes = await request(baseUrl)
        .post('/metadata')
        .set('Authorization', `Bearer ${APPLE_JANE_ADMIN_ACCESS_TOKEN}`)
        .field(
          'operations',
          JSON.stringify({
            query: UPLOAD_MUTATION,
            variables: { file: null, universalIdentifier },
          }),
        )
        .field('map', JSON.stringify({ '0': ['variables.file'] }))
        .attach('0', tarballBuffer, 'app.tar.gz')
        .expect(200);

      expect(uploadRes.body.errors).toBeUndefined();
      expect(uploadRes.body.data.uploadAppTarball.id).toBeDefined();

      try {
        const installRes = await gqlRequest(INSTALL_MUTATION, {
          universalIdentifier,
        }).expect(200);

        expect(installRes.body.errors).toBeUndefined();
        expect(installRes.body.data.installApplication).toBeDefined();
        expect(installRes.body.data.installApplication.id).toBeDefined();
      } finally {
        await cleanupApplicationAndAppRegistration({
          applicationUniversalIdentifier: universalIdentifier,
        });
      }
    }, 120000);
  });
});
