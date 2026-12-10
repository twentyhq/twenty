import gql from 'graphql-tag';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_FIELD_ID = uuidv4();

const APPLICATION_CORE_GRAPHQL_SCHEMA = gql`
  query ApplicationCoreGraphqlSchema($applicationUniversalIdentifier: String!) {
    applicationCoreGraphqlSchema(
      applicationUniversalIdentifier: $applicationUniversalIdentifier
    )
  }
`;

const findAppFieldOnOpportunity = async () => {
  const objects = await findManyObjectMetadataWithIndexes({
    expectToFail: false,
  });

  const appField = objects
    .find(
      (object) =>
        object.universalIdentifier ===
        STANDARD_OBJECTS.opportunity.universalIdentifier,
    )
    ?.fieldsList.find((field) => field.universalIdentifier === TEST_FIELD_ID);

  if (!appField) {
    throw new Error('App field not found on the standard Opportunity object');
  }

  return appField;
};

const getWorkspaceCustomApplicationSchema = async () => {
  const response = await makeMetadataApiRequest({
    query: APPLICATION_CORE_GRAPHQL_SCHEMA,
    variables: {
      applicationUniversalIdentifier:
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
    },
  });

  return response.body;
};

// The workspace custom application owns every workflow Code step, and its
// schema is what their SDK client is generated from.
describe('Workspace custom application schema with a unique field owned by another application', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App contributing a field to a standard object',
      sourcePath: 'test-unique-field-of-another-application',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          fields: [
            {
              universalIdentifier: TEST_FIELD_ID,
              type: FieldMetadataType.TEXT,
              name: 'appContributedDealReference',
              label: 'App Contributed Deal Reference',
              description: 'Text field contributed to the standard Opportunity',
              icon: 'IconId',
              objectUniversalIdentifier:
                STANDARD_OBJECTS.opportunity.universalIdentifier,
            },
          ],
        },
      }),
      expectToFail: false,
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('is generated before the workspace makes the field unique', async () => {
    const body = await getWorkspaceCustomApplicationSchema();

    expect(body.errors).toBeUndefined();
    expect(body.data.applicationCoreGraphqlSchema).toContain(
      'type Opportunity',
    );
  });

  it('is still generated once the workspace makes the field unique', async () => {
    const appField = await findAppFieldOnOpportunity();

    const { data } = await updateOneFieldMetadata({
      input: {
        idToUpdate: appField.id,
        updatePayload: { isUnique: true },
      },
      expectToFail: false,
      gqlFields: 'id isUnique',
    });

    expect(data.updateOneField.isUnique).toBe(true);

    const body = await getWorkspaceCustomApplicationSchema();

    expect(body.errors).toBeUndefined();

    const schema: string = body.data.applicationCoreGraphqlSchema;

    expect(schema).toContain('type Opportunity');
    expect(schema).toContain('input OpportunityWhereUniqueInput');
  }, 60000);
});
