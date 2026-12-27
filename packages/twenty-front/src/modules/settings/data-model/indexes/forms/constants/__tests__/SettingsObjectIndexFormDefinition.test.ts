import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_OBJECT_INDEX_FORM_DEFINITION } from '@/settings/data-model/indexes/forms/constants/SettingsObjectIndexFormDefinition';
import { type SettingsObjectIndexForm } from '@/settings/data-model/indexes/forms/types/SettingsObjectIndexForm';
import { encodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/encodeIndexableOptionValue';
import {
  IndexType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

const name = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: company,
  fieldName: 'name',
});
const address = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: company,
  fieldName: 'address',
});
const cityOptionValue = encodeIndexableOptionValue(address.id, 'addressCity');

const buildIntegration = (onUpdate = jest.fn()) =>
  buildSettingsFormAiIntegration<SettingsObjectIndexForm>({
    definition: SETTINGS_OBJECT_INDEX_FORM_DEFINITION,
    form: {
      values: {
        fields: [{ fieldMetadataId: name.id, subFieldName: null }],
        indexType: IndexType.BTREE,
      },
      indexableFields: [name, address],
    },
    formType: SettingsFormAiFormType.INDEX,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    onUpdate,
  });

describe('SETTINGS_OBJECT_INDEX_FORM_DEFINITION', () => {
  it('should offer each column, with one option per sub-field', () => {
    const { editableFields, values } = buildIntegration();
    const optionValues = editableFields[0].options?.map(({ value }) => value);

    expect(optionValues).toContain(name.id);
    expect(optionValues).toContain(cityOptionValue);
    expect(optionValues).not.toContain(address.id);
    expect(values).toEqual({ fields: [name.id], indexType: IndexType.BTREE });
  });

  it('should keep the order of the columns and drop repeated ones', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      fields: [cityOptionValue, name.id, cityOptionValue],
      indexType: 'GIN',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      fields: [
        { fieldMetadataId: address.id, subFieldName: 'addressCity' },
        { fieldMetadataId: name.id, subFieldName: null },
      ],
      indexType: IndexType.GIN,
    });
  });
});
