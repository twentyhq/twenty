import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { type FieldManifest, type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  RelationOnDeleteAction,
  RelationType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_OBJECT_ID = uuidv4();
const MORPH_TARGET_FIELD_ID = uuidv4();
const REVERSE_FIELD_ID = uuidv4();

const COMPANY_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.company.universalIdentifier;
const COMPANY_DOMAIN_NAME_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.company.fields.domainName.universalIdentifier;

const FORGED_MORPH_TARGET_FIELD: FieldManifest = {
  universalIdentifier: MORPH_TARGET_FIELD_ID,
  type: FieldMetadataType.MORPH_RELATION,
  name: 'forgedMorphForgedMorphTarget',
  label: 'Forged morph',
  isNullable: true,
  objectUniversalIdentifier: COMPANY_UNIVERSAL_IDENTIFIER,
  morphId: COMPANY_DOMAIN_NAME_UNIVERSAL_IDENTIFIER,
  relationTargetObjectMetadataUniversalIdentifier: TEST_OBJECT_ID,
  relationTargetFieldMetadataUniversalIdentifier: REVERSE_FIELD_ID,
  universalSettings: {
    relationType: RelationType.MANY_TO_ONE,
    onDelete: RelationOnDeleteAction.SET_NULL,
    joinColumnName: 'forgedMorphForgedMorphTargetId',
  },
};

const buildManifestWithForgedMorphId = (): Manifest =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides: {
      objects: [
        buildDefaultObjectManifest({
          applicationUniversalIdentifier: TEST_APP_ID,
          universalIdentifier: TEST_OBJECT_ID,
          nameSingular: 'forgedMorphTarget',
          namePlural: 'forgedMorphTargets',
          labelSingular: 'Forged Morph Target',
          labelPlural: 'Forged Morph Targets',
          additionalFields: [
            {
              universalIdentifier: REVERSE_FIELD_ID,
              type: FieldMetadataType.RELATION,
              name: 'forgedMorphCompanies',
              label: 'Forged Morph Companies',
              relationTargetObjectMetadataUniversalIdentifier:
                COMPANY_UNIVERSAL_IDENTIFIER,
              relationTargetFieldMetadataUniversalIdentifier:
                MORPH_TARGET_FIELD_ID,
              universalSettings: {
                relationType: RelationType.ONE_TO_MANY,
              },
            },
          ],
        }),
      ],
      fields: [FORGED_MORPH_TARGET_FIELD],
    },
  });

describe('Sync application should reject a morph relation whose morphId references a field that is not its head', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Test Forged Morph Id App',
      description: 'App for testing forged morph ids',
      sourcePath: 'test-forged-morph-id',
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('rejects a morphId pointing at a standard field and leaves that field intact', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifestWithForgedMorphId(),
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe('METADATA_VALIDATION_FAILED');
    expect(JSON.stringify(errors[0])).toContain(
      'Morph relation field morph id must reference a morph relation head on the same object',
    );

    const objects = await findManyObjectMetadataWithIndexes({
      expectToFail: false,
    });

    const company = objects.find(
      (objectMetadata) =>
        objectMetadata.universalIdentifier === COMPANY_UNIVERSAL_IDENTIFIER,
    );

    expect(
      company?.fieldsList.some(
        (field) =>
          field.universalIdentifier ===
          COMPANY_DOMAIN_NAME_UNIVERSAL_IDENTIFIER,
      ),
    ).toBe(true);
  }, 60000);
});
