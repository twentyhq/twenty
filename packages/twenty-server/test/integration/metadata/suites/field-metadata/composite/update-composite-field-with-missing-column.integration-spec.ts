import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { FieldMetadataType } from 'twenty-shared/types';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const TABLE_NAME = '_missingCompositeColumnTestObject';

const findColumnNames = async (columnNamePrefix: string): Promise<string[]> => {
  const columns: { columnName: string }[] = await global.testDataSource.query(
    `SELECT column_name AS "columnName"
     FROM information_schema.columns
     WHERE table_schema = $1 AND table_name = $2 AND column_name LIKE $3`,
    [SCHEMA, TABLE_NAME, `${columnNamePrefix}%`],
  );

  return columns.map(({ columnName }) => columnName).sort();
};

const dropColumn = async (columnName: string) =>
  global.testDataSource.query(
    `ALTER TABLE "${SCHEMA}"."${TABLE_NAME}" DROP COLUMN "${columnName}"`,
  );

describe('Composite field update with a sub-field column not yet created', () => {
  let objectMetadataId = '';
  let fieldMetadataId = '';

  beforeAll(async () => {
    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      input: {
        nameSingular: 'missingCompositeColumnTestObject',
        namePlural: 'missingCompositeColumnTestObjects',
        labelSingular: 'Missing Composite Column Test Object',
        labelPlural: 'Missing Composite Column Test Objects',
        icon: 'IconPhone',
      },
    });

    objectMetadataId = createOneObject.id;

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      input: {
        name: 'mobile',
        label: 'Mobile',
        type: FieldMetadataType.PHONES,
        objectMetadataId,
      },
      gqlFields: 'id',
    });

    fieldMetadataId = createOneField.id;
  });

  afterAll(async () => {
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      input: { idToDelete: objectMetadataId },
    });
  });

  it('should add the missing column before changing the default value', async () => {
    await dropColumn('mobilePrimaryPhoneCategory');

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: fieldMetadataId,
        updatePayload: {
          defaultValue: {
            primaryPhoneNumber: "''",
            primaryPhoneCountryCode: "'FR'",
            primaryPhoneCallingCode: "'+33'",
            primaryPhoneCategory: null,
            additionalPhones: null,
          },
        },
      },
      gqlFields: 'id',
    });

    expect(await findColumnNames('mobilePrimaryPhoneCategory')).toEqual([
      'mobilePrimaryPhoneCategory',
    ]);
  });

  it('should add the missing column before renaming the field', async () => {
    await dropColumn('mobilePrimaryPhoneCategory');

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: fieldMetadataId,
        updatePayload: { name: 'cellPhone', label: 'Cell phone' },
      },
      gqlFields: 'id',
    });

    expect(await findColumnNames('mobile')).toEqual([]);
    expect(await findColumnNames('cellPhone')).toEqual([
      'cellPhoneAdditionalPhones',
      'cellPhonePrimaryPhoneCallingCode',
      'cellPhonePrimaryPhoneCategory',
      'cellPhonePrimaryPhoneCountryCode',
      'cellPhonePrimaryPhoneNumber',
    ]);
  });
});
