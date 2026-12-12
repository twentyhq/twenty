import gql from 'graphql-tag';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_FIELD_ID = uuidv4();

const APP_FIELD_NAME = 'appContributedDealReference';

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

  if (!isDefined(appField)) {
    throw new Error('App field not found on the standard Opportunity object');
  }

  return appField;
};

const getWorkspaceCustomApplicationSchema = async (): Promise<string> => {
  const response = await makeMetadataApiRequest({
    query: APPLICATION_CORE_GRAPHQL_SCHEMA,
    variables: {
      applicationUniversalIdentifier:
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
    },
  });

  expect(response.body.errors).toBeUndefined();

  return response.body.data.applicationCoreGraphqlSchema;
};

const extractSchemaBlock = ({
  schema,
  blockHeader,
}: {
  schema: string;
  blockHeader: string;
}): string => {
  const blockStart = schema.indexOf(`${blockHeader} {`);

  if (blockStart === -1) {
    throw new Error(`"${blockHeader}" not found in the schema`);
  }

  return schema.slice(blockStart, schema.indexOf('\n}', blockStart));
};

describe('Workspace custom application schema with another application installed', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Application',
      description: 'App contributing an object and a standard object field',
      sourcePath: 'test-workspace-custom-application-schema',
    });

    await syncApplication({
      manifest: buildBaseManifest({
        appId: TEST_APP_ID,
        roleId: TEST_ROLE_ID,
        overrides: {
          objects: [
            buildDefaultObjectManifest({
              applicationUniversalIdentifier: TEST_APP_ID,
              nameSingular: 'appContributedTicket',
              namePlural: 'appContributedTickets',
              labelSingular: 'App Contributed Ticket',
              labelPlural: 'App Contributed Tickets',
            }),
          ],
          fields: [
            {
              universalIdentifier: TEST_FIELD_ID,
              type: FieldMetadataType.TEXT,
              name: APP_FIELD_NAME,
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

  it('exposes the objects and fields of the other application', async () => {
    const schema = await getWorkspaceCustomApplicationSchema();

    expect(
      extractSchemaBlock({ schema, blockHeader: 'type AppContributedTicket' }),
    ).toContain('id: UUID!');
    expect(
      extractSchemaBlock({ schema, blockHeader: 'type Opportunity' }),
    ).toContain(`${APP_FIELD_NAME}: String`);
  });

  it('lets a relation connect by the field once the workspace makes it unique', async () => {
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

    const schema = await getWorkspaceCustomApplicationSchema();

    expect(
      extractSchemaBlock({
        schema,
        blockHeader: 'input OpportunityWhereUniqueInput',
      }),
    ).toContain(APP_FIELD_NAME);
  }, 60000);
});
