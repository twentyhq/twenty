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
  it('should expose the label, icon and formula with their unsaved values', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'formula',
    ]);
    expect(values).toEqual({
      label: 'Renewal',
      icon: 'IconCalendarEvent',
      formula: null,
    });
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
      'formula',
    ]);
    expect(values.options).toEqual([{ label: 'Won', color: 'green' }]);
  });

  it('should give a select formula the values of the active options', () => {
    const { editableFields } = buildNewFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      fieldType: FieldMetadataType.SELECT,
      values: {
        label: 'Stage',
        icon: 'IconTag',
        options: [
          {
            id: 'won-id',
            label: 'Won',
            value: 'CLOSED_WON',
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

    const formulaDescription = editableFields.find(
      ({ name }) => name === 'formula',
    )?.description;

    expect(formulaDescription).toContain("'CLOSED_WON' for Won");
    expect(formulaDescription).not.toContain('OLD');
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

  it('should not expose a formula for a type that cannot have one', () => {
    const { editableFields, values } = buildNewFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      fieldType: FieldMetadataType.EMAILS,
      values: { label: 'Emails', icon: 'IconMail', formula: 'name' },
      validationErrors: [],
      onUpdate: jest.fn(),
    });

    expect(editableFields.map(({ name }) => name)).toEqual(['label', 'icon']);
    expect(values).not.toHaveProperty('formula');
  });

  it('should expose the currency formula of a currency field', () => {
    const { editableFields, values } = buildNewFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      fieldType: FieldMetadataType.CURRENCY,
      values: {
        label: 'Revenue',
        icon: 'IconMoneybag',
        formula: 'annualRecurringRevenue.amountMicros * 2',
        formulaCurrencyCode: '',
      },
      validationErrors: [],
      onUpdate: jest.fn(),
    });

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'formula',
      'formulaCurrencyCode',
    ]);
    expect(values).toMatchObject({
      formula: 'annualRecurringRevenue.amountMicros * 2',
      formulaCurrencyCode: null,
    });
  });

  it('should pass on a formula update', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      formula: "dateAdd(createdAt, 1, 'YEAR')",
    });

    expect(onUpdate).toHaveBeenCalledWith({
      formula: "dateAdd(createdAt, 1, 'YEAR')",
    });
  });

  it('should clear the formula when the update removes it', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({ formula: null });

    expect(onUpdate).toHaveBeenCalledWith({ formula: '' });
  });
});
