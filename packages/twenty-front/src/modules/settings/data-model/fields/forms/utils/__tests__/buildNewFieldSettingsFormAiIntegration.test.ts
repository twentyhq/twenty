import { buildNewFieldSettingsFormAiIntegration } from '@/settings/data-model/fields/forms/utils/buildNewFieldSettingsFormAiIntegration';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');
const person = getMockObjectMetadataItemOrThrow('person');
const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const remoteObjectMetadataItem = {
  ...getMockObjectMetadataItemOrThrow('pet'),
  isRemote: true,
};

const buildRelationIntegration = ({
  onUpdate = jest.fn(),
  morphRelationObjectMetadataIds = [person.id],
}: {
  onUpdate?: jest.Mock;
  morphRelationObjectMetadataIds?: string[];
} = {}) =>
  buildNewFieldSettingsFormAiIntegration({
    objectMetadataItem: company,
    objectMetadataItems: [person, opportunity, remoteObjectMetadataItem],
    countries: [],
    fieldType: FieldMetadataType.MORPH_RELATION,
    values: {
      label: 'People',
      icon: 'IconUsers',
      relationType: RelationType.ONE_TO_MANY,
      morphRelationObjectMetadataIds,
      targetFieldLabel: 'Company',
      iconOnDestination: 'IconBuildingSkyscraper',
    },
    validationErrors: [],
    onUpdate,
  });

const buildIntegration = (onUpdate = jest.fn()) =>
  buildNewFieldSettingsFormAiIntegration({
    objectMetadataItem: company,
    objectMetadataItems: [],
    countries: [],
    fieldType: FieldMetadataType.DATE,
    values: { label: 'Renewal', icon: 'IconCalendarEvent' },
    validationErrors: [],
    onUpdate,
  });

describe('buildNewFieldSettingsFormAiIntegration', () => {
  it('should expose the label, icon, formula and type settings with their unsaved values', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'formula',
      'displayFormat',
      'customDateFormat',
    ]);
    expect(values).toEqual({
      label: 'Renewal',
      icon: 'IconCalendarEvent',
      formula: null,
      displayFormat: 'USER_SETTINGS',
      customDateFormat: null,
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
      objectMetadataItems: [],
      countries: [],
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
      objectMetadataItems: [],
      countries: [],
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
      objectMetadataItems: [],
      countries: [],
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
      objectMetadataItems: [],
      countries: [],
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
      objectMetadataItems: [],
      countries: [],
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
      'defaultCurrency',
      'currencyFormat',
      'decimals',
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

  it('should expose the relation settings with the eligible destination objects', () => {
    const { editableFields, values } = buildRelationIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'relationType',
      'targetObject',
      'targetFieldLabel',
      'iconOnDestination',
    ]);
    expect(
      editableFields.find(({ name }) => name === 'targetObject')?.options,
    ).toEqual([
      { value: person.id, label: person.labelSingular },
      { value: opportunity.id, label: opportunity.labelSingular },
    ]);
    expect(values).toMatchObject({
      relationType: RelationType.ONE_TO_MANY,
      targetObject: person.id,
      targetFieldLabel: 'Company',
      iconOnDestination: 'IconBuildingSkyscraper',
    });
  });

  it('should turn a relation update into the relation form values', () => {
    const onUpdate = jest.fn();

    buildRelationIntegration({ onUpdate }).onUpdate({
      relationType: RelationType.MANY_TO_ONE,
      targetObject: opportunity.id,
      targetFieldLabel: 'Companies',
      iconOnDestination: 'IconBuildingSkyscraper',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      relationType: RelationType.MANY_TO_ONE,
      morphRelationObjectMetadataIds: [opportunity.id],
      targetFieldLabel: 'Companies',
      iconOnDestination: 'IconBuildingSkyscraper',
    });
  });

  it('should ignore a destination object that cannot be a relation target', () => {
    const onUpdate = jest.fn();

    buildRelationIntegration({ onUpdate }).onUpdate({
      targetObject: remoteObjectMetadataItem.id,
    });

    expect(onUpdate).toHaveBeenCalledWith({});
  });

  it('should keep a destination picked among several out of the AI reach', () => {
    const onUpdate = jest.fn();
    const {
      editableFields,
      values,
      onUpdate: applyUpdate,
    } = buildRelationIntegration({
      onUpdate,
      morphRelationObjectMetadataIds: [person.id, opportunity.id],
    });

    applyUpdate({ targetObject: person.id });

    expect(editableFields.map(({ name }) => name)).not.toContain(
      'targetObject',
    );
    expect(values).not.toHaveProperty('targetObject');
    expect(onUpdate).toHaveBeenCalledWith({});
  });
});
