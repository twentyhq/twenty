import { buildNewFieldSettingsFormAiIntegration } from '@/settings/data-model/fields/forms/utils/buildNewFieldSettingsFormAiIntegration';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');

const buildIntegration = (onUpdate = jest.fn()) =>
  buildNewFieldSettingsFormAiIntegration({
    objectMetadataItem: company,
    fieldType: FieldMetadataType.DATE,
    values: { label: 'Renewal', icon: 'IconCalendarEvent' },
    validationErrors: [],
    onUpdate,
  });

describe('buildNewFieldSettingsFormAiIntegration', () => {
  it('should expose the label and icon with their unsaved values', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual(['label', 'icon']);
    expect(values).toEqual({ label: 'Renewal', icon: 'IconCalendarEvent' });
  });

  it('should give the field type and every existing field name as context', () => {
    const { context } = buildIntegration();

    expect(context.fieldType).toBe(FieldMetadataType.DATE);
    expect(context.existingFields).toHaveLength(company.fields.length);
  });

  it('should expose the active options of a select field as a list', () => {
    const { editableFields, values } = buildNewFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      fieldType: FieldMetadataType.SELECT,
      values: {
        label: 'Stage',
        icon: 'IconTag',
        options: [
          {
            id: 'won-id',
            label: 'Won',
            value: 'WON',
            color: 'green',
            position: 0,
          },
          {
            id: 'old-id',
            label: 'Old',
            value: 'OLD',
            color: 'gray',
            position: 1,
            isActive: false,
          },
        ],
      },
      validationErrors: [],
      onUpdate: jest.fn(),
    });

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'options',
    ]);
    expect(values.options).toEqual([{ label: 'Won', color: 'green' }]);
  });

  it('should turn a list update into select options', () => {
    const onUpdate = jest.fn();

    buildNewFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      fieldType: FieldMetadataType.MULTI_SELECT,
      values: { label: 'Tags', icon: 'IconTag', options: [] },
      validationErrors: [],
      onUpdate,
    }).onUpdate({ options: [{ label: 'Hot', color: 'red' }] });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0][0].options).toMatchObject([
      { label: 'Hot', value: 'HOT', color: 'red', position: 0 },
    ]);
  });

  it('should pass on only the fields the update sets', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      label: 'Renewal date',
      icon: null,
    });

    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith({ label: 'Renewal date' });
  });
});
