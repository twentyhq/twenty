import gql from 'graphql-tag';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { uploadAppTarball } from 'test/integration/metadata/suites/application/utils/upload-app-tarball.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { v4 as uuidv4 } from 'uuid';

jest.setTimeout(120000);

const FIND_MARKETPLACE_APP_DETAIL = gql`
  query FindMarketplaceAppDetail($universalIdentifier: String!) {
    findMarketplaceAppDetail(universalIdentifier: $universalIdentifier) {
      defaultRole
    }
  }
`;

describe('Marketplace app detail defaultRole', () => {
  const universalIdentifier = uuidv4();
  const roleUniversalIdentifier = uuidv4();
  const recordsPermissions = {
    canReadAllRecords: true,
    objects: [
      {
        universalIdentifier: uuidv4(),
        objectUniversalIdentifier: STANDARD_OBJECTS.person.universalIdentifier,
        canCreateAllRecords: true,
        canUpdateAllRecords: false,
      },
    ],
  };

  beforeAll(async () => {
    jest.useRealTimers();

    const manifest = buildBaseManifest({
      appId: universalIdentifier,
      roleId: roleUniversalIdentifier,
      overrides: {
        roles: [
          {
            universalIdentifier: roleUniversalIdentifier,
            label: 'Create only',
            recordsPermissions,
          },
        ],
      },
    });
    const tarball = await createAppTarball({
      'manifest.json': JSON.stringify(manifest),
      'package.json': JSON.stringify({
        name: `test-default-role-${universalIdentifier}`,
        version: '1.0.0',
      }),
    });

    await uploadAppTarball({ tarballBuffer: tarball, universalIdentifier });

    // An upload keeps only the application part of the manifest, unlike the marketplace sync
    await global.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "manifest" = $1 WHERE "universalIdentifier" = $2`,
      [JSON.stringify(manifest), universalIdentifier],
    );
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: universalIdentifier,
    });

    jest.useFakeTimers();
  });

  it('returns the role as declared, with create access apart from update access', async () => {
    const response = await makeMetadataApiRequest({
      query: FIND_MARKETPLACE_APP_DETAIL,
      variables: { universalIdentifier },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.findMarketplaceAppDetail.defaultRole).toEqual(
      expect.objectContaining({
        universalIdentifier: roleUniversalIdentifier,
        recordsPermissions,
      }),
    );
  });
});
