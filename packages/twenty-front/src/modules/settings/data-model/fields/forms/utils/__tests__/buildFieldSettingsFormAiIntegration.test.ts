import {
  buildFieldSettingsFormAiIntegration,
  type FieldSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildFieldSettingsFormAiIntegration';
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
  buildFieldSettingsFormAiIntegration({
    objectMetadataItem: company,
    objectMetadataItems: [person, opportunity, remoteObjectMetadataItem],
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
  buildFieldSettingsFormAiIntegration({
    objectMetadataItem: company,
    objectMetadataItems: [],
    fieldType: FieldMetadataType.DATE,
    values: { label: 'Renewal', icon: 'IconCalendarEvent' },
    validationErrors: [],
    onUpdate,
  });

describe('buildFieldSettingsFormAiIntegration', () => {
  it('should expose the label, icon, formula and type settings with their unsaved values', () => {
    const { editableFields, values } = buildIntegration();

    expect(editableFields.map(({ name }) => name)).toEqual([
      'label',
      'icon',
      'formula',
      'displayFormat',
      'customUnicodeDateFormat',
    ]);
    expect(values).toEqual({
      label: 'Renewal',
      icon: 'IconCalendarEvent',
      formula: null,
      displayFormat: 'USER_SETTINGS',
      customUnicodeDateFormat: null,
    });
  });

  it('should give the field type and every existing field name as context', () => {
    const { context } = buildIntegration();

    expect(context.fieldType).toBe(FieldMetadataType.DATE);
    expect(context.otherFields).toHaveLength(company.fields.length);
    expect(context.existingFieldName).toBeUndefined();
  });

  it('should expose the active options of a select field as a list', () => {
    const { editableFields, values } = buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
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
    const { editableFields } = buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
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

    buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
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

  it('should refuse an empty list of options', () => {
    const { isValueAccepted } = buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
      fieldType: FieldMetadataType.SELECT,
      values: { label: 'Stage', icon: 'IconTag', options: [] },
      validationErrors: [],
      onUpdate: jest.fn(),
    });

    expect(isValueAccepted?.('options', { options: [] })).toBe(false);
    expect(
      isValueAccepted?.('options', {
        options: [{ label: 'Won', color: 'green' }],
      }),
    ).toBe(true);
  });

  it('should refuse the values its type refuses', () => {
    const { isValueAccepted } = buildIntegration();

    expect(isValueAccepted?.('label', { label: 'Renewal' })).toBe(true);
    expect(
      isValueAccepted?.('customUnicodeDateFormat', {
        customUnicodeDateFormat: 'DD/MM/YYYY',
      }),
    ).toBe(false);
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
    const { editableFields, values } = buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
      fieldType: FieldMetadataType.EMAILS,
      values: { label: 'Emails', icon: 'IconMail', formula: 'name' },
      validationErrors: [],
      onUpdate: jest.fn(),
    });

    expect(editableFields.map(({ name }) => name)).toEqual(['label', 'icon']);
    expect(values).not.toHaveProperty('formula');
  });

  it('should expose the currency formula of a currency field', () => {
    const { editableFields, values } = buildFieldSettingsFormAiIntegration({
      objectMetadataItem: company,
      objectMetadataItems: [],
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
      'currencyCode',
      'format',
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

  describe('with an existing field', () => {
    const savedOptions = [
      { id: 'won-id', label: 'Won', value: 'WON', color: 'green' as const },
      { id: 'lost-id', label: 'Lost', value: 'LOST', color: 'red' as const },
    ].map((option, position) => ({ ...option, position }));

    const buildExistingFieldIntegration = ({
      isCustom = true,
      fieldType = FieldMetadataType.SELECT,
      defaultValue = null,
      onUpdate = jest.fn(),
    }: {
      isCustom?: boolean;
      fieldType?: FieldMetadataType;
      defaultValue?: FieldSettingsFormAiValues['defaultValue'];
      onUpdate?: jest.Mock;
    } = {}) =>
      buildFieldSettingsFormAiIntegration({
        objectMetadataItem: company,
        objectMetadataItems: [person],
        existingFieldMetadataItem: {
          id: company.fields[0].id,
          name: company.fields[0].name,
          options: savedOptions,
          isCustom,
        },
        fieldType,
        values: {
          label: 'Stage',
          icon: 'IconTag',
          description: 'Where the deal stands',
          options: [
            ...savedOptions,
            {
              id: 'draft-id',
              label: 'Draft',
              value: 'DRAFT',
              color: 'gray',
              position: 2,
            },
          ],
          defaultValue,
        },
        validationErrors: [],
        onUpdate,
      });

    it('should give the value of saved options only', () => {
      const { values, context } = buildExistingFieldIntegration();

      expect(values.options).toEqual([
        { label: 'Won', value: 'WON', color: 'green' },
        { label: 'Lost', value: 'LOST', color: 'red' },
        { label: 'Draft', color: 'gray' },
      ]);
      expect(context.existingFieldName).toBe(company.fields[0].name);
      expect(context.otherFields).toHaveLength(company.fields.length - 1);
    });

    it('should keep the value of a renamed option and deactivate a saved one left out', () => {
      const onUpdate = jest.fn();

      buildExistingFieldIntegration({ onUpdate }).onUpdate({
        options: [{ label: 'Signed', value: 'WON' }],
      });

      expect(onUpdate).toHaveBeenCalledWith({
        options: [
          expect.objectContaining({
            id: 'won-id',
            label: 'Signed',
            value: 'WON',
          }),
          expect.objectContaining({ id: 'lost-id', isActive: false }),
        ],
      });
    });

    it('should keep the default option active', () => {
      const onUpdate = jest.fn();

      buildExistingFieldIntegration({
        defaultValue: "'LOST'",
        onUpdate,
      }).onUpdate({ options: [{ label: 'Won', value: 'WON' }] });

      const [{ options }] = onUpdate.mock.calls[0];

      expect(options).toHaveLength(2);
      expect(options[1]).toMatchObject({ id: 'lost-id' });
      expect(options[1].isActive).toBeUndefined();
    });

    it('should keep the value of an unsaved default option when it is renamed', () => {
      const onUpdate = jest.fn();
      const integration = buildExistingFieldIntegration({
        defaultValue: "'DRAFT'",
        onUpdate,
      });

      expect(integration.values.options).toContainEqual({
        label: 'Draft',
        value: 'DRAFT',
        color: 'gray',
      });

      integration.onUpdate({
        options: [
          { label: 'Won', value: 'WON' },
          { label: 'Lost', value: 'LOST' },
          { label: 'Pending', value: 'DRAFT' },
        ],
      });

      const [{ options }] = onUpdate.mock.calls[0];

      expect(options).toHaveLength(3);
      expect(options[2]).toMatchObject({
        id: 'draft-id',
        label: 'Pending',
        value: 'DRAFT',
      });
    });

    it('should keep an unsaved default option left out of the list', () => {
      const onUpdate = jest.fn();

      buildExistingFieldIntegration({
        defaultValue: "'DRAFT'",
        onUpdate,
      }).onUpdate({ options: [{ label: 'Won', value: 'WON' }] });

      const [{ options }] = onUpdate.mock.calls[0];

      expect(options[1]).toMatchObject({ id: 'draft-id', value: 'DRAFT' });
      expect(options[1].isActive).toBeUndefined();
    });

    it('should leave out the formula of a standard field', () => {
      const { editableFields } = buildExistingFieldIntegration({
        isCustom: false,
      });

      expect(editableFields.map(({ name }) => name)).toEqual([
        'label',
        'icon',
        'description',
        'options',
      ]);
    });

    it('should offer only the icon and description of a custom relation', () => {
      const { editableFields } = buildExistingFieldIntegration({
        fieldType: FieldMetadataType.MORPH_RELATION,
      });

      expect(editableFields.map(({ name }) => name)).toEqual([
        'icon',
        'description',
      ]);
    });

    it('should clear the description', () => {
      const onUpdate = jest.fn();

      buildExistingFieldIntegration({ onUpdate }).onUpdate({
        description: null,
      });

      expect(onUpdate).toHaveBeenCalledWith({ description: '' });
    });
  });
});
