import { setupI18n } from '@lingui/core';
import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { generateMessageId } from 'twenty-shared/i18n';
import { FieldMetadataType } from 'twenty-shared/types';

import { messages as frenchMessages } from 'src/engine/core-modules/i18n/locales/generated/fr-FR';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'e1b2c3d4-0001-4000-a000-0000000000e1';
const TEST_ROLE_ID = 'e1b2c3d4-0002-4000-a000-0000000000e2';
const TEST_OBJECT_ID = 'e1b2c3d4-0003-4000-a000-0000000000e3';
const NAME_FIELD_ID = 'e1b2c3d4-0100-4000-a000-0000000000e1';
const DESCRIBED_FIELD_ID = 'e1b2c3d4-0100-4000-a000-0000000000e2';

type PresentedField = { label: string; description: string; icon: string };

const PRESENTED_FIELDS = 'id label description icon';

const pickPresentedField = ({ label, description, icon }: PresentedField) => ({
  label,
  description,
  icon,
});

const requestMetadata = async (
  query: string,
  variables: Record<string, unknown>,
  locale: string,
) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/metadata')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('x-locale', locale)
    .send({ query, variables });

  expect(response.body.errors).toBeUndefined();

  return response.body.data;
};

const findFieldThroughEveryQuery = async (
  fieldMetadataId: string,
  locale: string,
): Promise<PresentedField[]> => {
  const { field, fields } = await requestMetadata(
    `query ($id: UUID!) {
      field(id: $id) {
        ${PRESENTED_FIELDS}
        object {
          fieldsList { ${PRESENTED_FIELDS} }
          fields(paging: { first: 1000 }) {
            edges { node { ${PRESENTED_FIELDS} } }
          }
        }
      }
      fields(filter: { id: { eq: $id } }) {
        edges { node { ${PRESENTED_FIELDS} } }
      }
    }`,
    { id: fieldMetadataId },
    locale,
  );
  const isRequestedField = ({ id }: { id: string }) => id === fieldMetadataId;

  return [
    field,
    fields.edges[0].node,
    field.object.fieldsList.find(isRequestedField),
    field.object.fields.edges
      .map(({ node }: { node: { id: string } }) => node)
      .find(isRequestedField),
  ].map(pickPresentedField);
};

const updateField = async (
  id: string,
  update: Partial<PresentedField>,
  locale: string,
): Promise<PresentedField> => {
  const { updateOneField } = await requestMetadata(
    `mutation ($input: UpdateOneFieldMetadataInput!) {
      updateOneField(input: $input) { ${PRESENTED_FIELDS} }
    }`,
    { input: { id, update } },
    locale,
  );

  return pickPresentedField(updateOneField);
};

const findStoredField = async (objectName: string, fieldName: string) => {
  const [field] = await globalThis.testDataSource.query(
    `SELECT field.id, field.label, field.description, field.icon
      FROM core."fieldMetadata" field
      JOIN core."objectMetadata" object ON object.id = field."objectMetadataId"
      WHERE field."workspaceId" = $1 AND object."nameSingular" = $2 AND field.name = $3`,
    [SEED_APPLE_WORKSPACE_ID, objectName, fieldName],
  );

  return field;
};

const frenchI18n = setupI18n({
  locale: 'fr-FR',
  messages: { 'fr-FR': frenchMessages },
});

const translateToFrench = (source: string, property: string) => {
  const messageId = generateMessageId(source, `fieldMetadata.${property}`);
  const translation = frenchI18n._(messageId);

  return translation === messageId ? source : translation;
};

const toFrenchField = ({ label, description, icon }: PresentedField) => ({
  label: translateToFrench(label, 'label'),
  description: translateToFrench(description, 'description'),
  icon,
});

describe('Field metadata translation', () => {
  it('translates a standard field through every query', async () => {
    const field = await findStoredField('company', 'people');
    const frenchField = toFrenchField(field);

    expect(frenchField.label).not.toBe(field.label);
    expect(await findFieldThroughEveryQuery(field.id, 'fr-FR')).toEqual(
      Array(4).fill(frenchField),
    );
    expect(await findFieldThroughEveryQuery(field.id, 'en')).toEqual(
      Array(4).fill(pickPresentedField(field)),
    );
  });

  // "Note" is also a source label, which Italian translates to "Nota"
  it('does not translate a label that is already translated', async () => {
    const field = await findStoredField('company', 'noteTargets');
    const presentedFields = await findFieldThroughEveryQuery(field.id, 'it-IT');

    expect(field.label).toBe('Notes');
    expect(presentedFields.map(({ label }) => label)).toEqual(
      Array(4).fill('Note'),
    );
  });

  it('translates both ends of a relation', async () => {
    const source = await findStoredField('person', 'company');
    const target = await findStoredField('company', 'people');
    const { field } = await requestMetadata(
      `query ($id: UUID!) {
        field(id: $id) {
          relation {
            sourceFieldMetadata { ${PRESENTED_FIELDS} }
            targetFieldMetadata { ${PRESENTED_FIELDS} }
          }
        }
      }`,
      { id: source.id },
      'fr-FR',
    );

    expect(pickPresentedField(field.relation.sourceFieldMetadata)).toEqual(
      toFrenchField(source),
    );
    expect(pickPresentedField(field.relation.targetFieldMetadata)).toEqual(
      toFrenchField(target),
    );
  });

  it('translates the target of a morph relation', async () => {
    const source = await findStoredField('noteTarget', 'targetCompany');
    const target = await findStoredField('company', 'noteTargets');
    const { field } = await requestMetadata(
      `query ($id: UUID!) {
        field(id: $id) {
          morphRelations { targetFieldMetadata { ${PRESENTED_FIELDS} } }
        }
      }`,
      { id: source.id },
      'fr-FR',
    );
    const targetFields = field.morphRelations.map(
      ({ targetFieldMetadata }: { targetFieldMetadata: PresentedField }) =>
        targetFieldMetadata,
    );

    expect(
      pickPresentedField(
        targetFields.find(({ id }: { id: string }) => id === target.id),
      ),
    ).toEqual(toFrenchField(target));
  });

  it('returns workspace overrides and translates what is not overridden', async () => {
    const field = await findStoredField('company', 'employees');
    const expectedField = {
      ...toFrenchField(field),
      label: 'Headcount',
      icon: 'IconStar',
    };

    try {
      expect(
        await updateField(
          field.id,
          { label: 'Headcount', icon: 'IconStar' },
          'fr-FR',
        ),
      ).toEqual(expectedField);
      expect(await findFieldThroughEveryQuery(field.id, 'fr-FR')).toEqual(
        Array(4).fill(expectedField),
      );
    } finally {
      await updateField(field.id, pickPresentedField(field), 'en');
    }
  });

  describe('fields of an installed application', () => {
    beforeAll(async () => {
      await setupApplicationForSync({
        applicationUniversalIdentifier: TEST_APP_ID,
        name: 'Test Field Translation App',
        description: 'App for testing field translations',
        sourcePath: 'test-field-translation',
      });
      await globalThis.testDataSource.query(
        `INSERT INTO core."applicationTranslation" ("applicationRegistrationId", locale, messages)
          SELECT id, 'fr-FR', $2::jsonb FROM core."applicationRegistration"
          WHERE "universalIdentifier" = $1`,
        [
          TEST_APP_ID,
          JSON.stringify({
            [generateMessageId('Renewal window', 'fieldMetadata.label')]:
              'Fenêtre de renouvellement',
            [generateMessageId(
              'When it can be renewed',
              'fieldMetadata.description',
            )]: 'Quand il peut être renouvelé',
          }),
        ],
      );
      await syncApplication({
        manifest: buildBaseManifest({
          appId: TEST_APP_ID,
          roleId: TEST_ROLE_ID,
          overrides: {
            objects: [
              {
                universalIdentifier: TEST_OBJECT_ID,
                nameSingular: 'fieldTranslationSubject',
                namePlural: 'fieldTranslationSubjects',
                labelSingular: 'Field Translation Subject',
                labelPlural: 'Field Translation Subjects',
                labelIdentifierFieldMetadataUniversalIdentifier: NAME_FIELD_ID,
                fields: [
                  {
                    universalIdentifier: NAME_FIELD_ID,
                    name: 'name',
                    label: 'Untranslated subject',
                    type: FieldMetadataType.TEXT,
                  },
                  {
                    universalIdentifier: DESCRIBED_FIELD_ID,
                    name: 'renewalWindow',
                    label: 'Renewal window',
                    description: 'When it can be renewed',
                    icon: 'IconClock',
                    type: FieldMetadataType.TEXT,
                  },
                ],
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

    it('translates with the application catalog', async () => {
      const field = await findStoredField(
        'fieldTranslationSubject',
        'renewalWindow',
      );

      expect(await findFieldThroughEveryQuery(field.id, 'fr-FR')).toEqual(
        Array(4).fill({
          label: 'Fenêtre de renouvellement',
          description: 'Quand il peut être renouvelé',
          icon: 'IconClock',
        }),
      );
    });

    it('returns empty strings for a missing description and icon', async () => {
      const field = await findStoredField('fieldTranslationSubject', 'name');

      expect(field.description).toBeNull();
      expect(field.icon).toBeNull();
      expect(await findFieldThroughEveryQuery(field.id, 'fr-FR')).toEqual(
        Array(4).fill({
          label: 'Untranslated subject',
          description: '',
          icon: '',
        }),
      );
    });
  });
});
