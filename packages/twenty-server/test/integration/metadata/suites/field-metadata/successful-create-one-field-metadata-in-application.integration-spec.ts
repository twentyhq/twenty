import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import {
  FeatureFlagKey,
  FieldMetadataType,
  RelationType,
} from 'twenty-shared/types';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Create a field in a chosen application', () => {
  let application: ApplicationWithVariable;
  let objectMetadataId: string;
  let customApplicationId: string;

  beforeAll(async () => {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_TEAMS_APPLICATION_METADATA_API_ENABLED,
      value: true,
      expectToFail: false,
    });

    application = await setupApplicationWithVariable({
      name: 'Field Target Application',
      variableKey: 'FIELD_TARGET',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.DATA_MODEL],
    });

    const { data } = await createOneObjectMetadata({
      input: {
        nameSingular: 'fieldTarget',
        namePlural: 'fieldTargets',
        labelSingular: 'Field target',
        labelPlural: 'Field targets',
        icon: 'IconBox',
      },
      gqlFields: 'id applicationId',
      expectToFail: false,
    });

    objectMetadataId = data.createOneObject.id;
    customApplicationId = data.createOneObject.applicationId as string;
  }, 90000);

  afterAll(async () => {
    await updateOneObjectMetadata({
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
      expectToFail: false,
    });
    await deleteOneObjectMetadata({
      input: { idToDelete: objectMetadataId },
      expectToFail: false,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_TEAMS_APPLICATION_METADATA_API_ENABLED,
      value: false,
      expectToFail: false,
    });
  }, 90000);

  const createTextField = async ({
    name,
    applicationId,
    token,
  }: {
    name: string;
    applicationId?: string;
    token?: string;
  }) => {
    const { data } = await createOneFieldMetadata({
      input: {
        name,
        label: name,
        type: FieldMetadataType.TEXT,
        objectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id applicationId',
      applicationId,
      token,
      expectToFail: false,
    });

    return data.createOneField;
  };

  it('stores the field in the chosen application', async () => {
    const field = await createTextField({
      name: 'chosenApplication',
      applicationId: application.id,
    });

    expect(field.applicationId).toBe(application.id);
  }, 60000);

  it('stores both sides of a relation in the chosen application', async () => {
    const { data } = await createOneFieldMetadata({
      input: {
        name: 'parentTarget',
        label: 'Parent target',
        type: FieldMetadataType.RELATION,
        objectMetadataId,
        isLabelSyncedWithName: false,
        relationCreationPayload: {
          targetObjectMetadataId: objectMetadataId,
          targetFieldLabel: 'Child targets',
          targetFieldIcon: 'IconBox',
          type: RelationType.MANY_TO_ONE,
        },
      },
      gqlFields: `
        applicationId
        relation {
          targetFieldMetadata {
            id
          }
        }
      `,
      applicationId: application.id,
      expectToFail: false,
    });

    const { applicationId, relation } = data.createOneField;
    const [targetField] = await globalThis.testDataSource.query(
      `SELECT "applicationId" FROM core."fieldMetadata"
       WHERE id = $1 AND "workspaceId" = $2`,
      [relation?.targetFieldMetadata.id, SEED_APPLE_WORKSPACE_ID],
    );

    expect(applicationId).toBe(application.id);
    expect(targetField.applicationId).toBe(application.id);
  }, 60000);

  it('stores the field in the workspace custom application by default', async () => {
    const field = await createTextField({ name: 'defaultApplication' });

    expect(field.applicationId).toBe(customApplicationId);
  }, 60000);

  it('accepts the workspace custom application as the chosen one', async () => {
    const field = await createTextField({
      name: 'customApplication',
      applicationId: customApplicationId,
    });

    expect(field.applicationId).toBe(customApplicationId);
  }, 60000);

  it('lets an application choose itself', async () => {
    const { applicationAccessToken } = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });

    const field = await createTextField({
      name: 'ownApplication',
      applicationId: application.id,
      token: applicationAccessToken.token,
    });

    expect(field.applicationId).toBe(application.id);
  }, 60000);
});
