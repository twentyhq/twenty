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
