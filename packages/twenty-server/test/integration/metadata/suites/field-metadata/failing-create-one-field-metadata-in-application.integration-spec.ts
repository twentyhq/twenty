import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';

import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const UNKNOWN_APPLICATION_ID = '20202020-0000-4000-8000-000000000000';

describe('Create a field in a chosen application should fail', () => {
  let application: ApplicationWithVariable;
  let standardApplicationId: string;
  let companyObjectMetadataId: string;

  const setFeatureFlag = (value: boolean) =>
    updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_TEAMS_APPLICATION_METADATA_API_ENABLED,
      value,
      expectToFail: false,
    });

  const setRegistrationOwnerWorkspaceId = (workspaceId: string) =>
    globalThis.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "workspaceId" = $1
       WHERE "universalIdentifier" = $2`,
      [workspaceId, application.universalIdentifier],
    );

  const expectCreationToFail = async ({
    applicationId,
    token,
  }: {
    applicationId: string;
    token?: string;
  }) => {
    const { errors } = await createOneFieldMetadata({
      input: {
        name: 'refusedField',
        label: 'Refused field',
        type: FieldMetadataType.TEXT,
        objectMetadataId: companyObjectMetadataId,
        isLabelSyncedWithName: false,
      },
      applicationId,
      token,
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({
      errors,
      normalizeMessage: (message) =>
        message.replace(
          application.universalIdentifier,
          '<applicationUniversalIdentifier>',
        ),
    });
  };

  beforeAll(async () => {
    await setFeatureFlag(true);

    application = await setupApplicationWithVariable({
      name: 'Refused Target Application',
      variableKey: 'REFUSED_TARGET',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.DATA_MODEL],
    });

    const { data } = await findOneApplication({
      input: {
        universalIdentifier: TWENTY_STANDARD_APPLICATION.universalIdentifier,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    standardApplicationId = data.findOneApplication.id;

    const { objects } = await findManyObjectMetadata({
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: 'id nameSingular',
      expectToFail: false,
    });
    const companyObject = objects.find(
      ({ nameSingular }) => nameSingular === 'company',
    );

    if (!companyObject) {
      throw new Error('The company object is missing');
    }

    companyObjectMetadataId = companyObject.id;
  }, 90000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
    await setFeatureFlag(false);
  }, 90000);

  it('when the application is not installed', async () => {
    await expectCreationToFail({ applicationId: UNKNOWN_APPLICATION_ID });
  }, 60000);

  it('when the application is the standard one', async () => {
    await expectCreationToFail({ applicationId: standardApplicationId });
  }, 60000);

  it('when an application chooses another one', async () => {
    const { applicationAccessToken } = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });

    await expectCreationToFail({
      applicationId: standardApplicationId,
      token: applicationAccessToken.token,
    });
  }, 60000);

  describe('when another workspace owns the application registration', () => {
    beforeAll(() =>
      setRegistrationOwnerWorkspaceId(SEED_YCOMBINATOR_WORKSPACE_ID),
    );
    afterAll(() => setRegistrationOwnerWorkspaceId(SEED_APPLE_WORKSPACE_ID));

    it('refuses the field', async () => {
      await expectCreationToFail({ applicationId: application.id });
    }, 60000);
  });

  describe('when the feature flag is off', () => {
    beforeAll(() => setFeatureFlag(false));
    afterAll(() => setFeatureFlag(true));

    it('refuses the field', async () => {
      await expectCreationToFail({ applicationId: application.id });
    }, 60000);
  });
});
