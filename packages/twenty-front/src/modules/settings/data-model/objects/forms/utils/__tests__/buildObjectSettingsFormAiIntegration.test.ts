import { buildObjectSettingsFormAiIntegration } from '@/settings/data-model/objects/forms/utils/buildObjectSettingsFormAiIntegration';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const company = getMockObjectMetadataItemOrThrow('company');
const person = getMockObjectMetadataItemOrThrow('person');

const buildIntegration = (onUpdate = jest.fn()) =>
  buildObjectSettingsFormAiIntegration({
    objectMetadataItems: [company],
    values: { labelSingular: 'Invoice', color: 'gray' },
    validationErrors: [],
    onUpdate,
  });

describe('buildObjectSettingsFormAiIntegration', () => {
  it('should expose the unsaved values, empty ones as null', () => {
    expect(buildIntegration().values).toEqual({
      labelSingular: 'Invoice',
      labelPlural: null,
      icon: null,
      color: 'gray',
      description: null,
      skipNameField: 'false',
    });
  });

  it('should give the existing objects as context', () => {
    expect(buildIntegration().context).toEqual({
      existingObjects: [
        {
          nameSingular: company.nameSingular,
          namePlural: company.namePlural,
          labelSingular: company.labelSingular,
          labelPlural: company.labelPlural,
          color: company.color,
        },
      ],
    });
  });

  it('should leave out the color and Name field of an existing standard object', () => {
    const { editableFields, values, context, isAutoSaved } =
      buildObjectSettingsFormAiIntegration({
        objectMetadataItems: [company, person],
        existingObject: {
          id: company.id,
          isCustom: false,
          isLabelSyncedWithName: true,
        },
        values: { labelSingular: 'Company', labelPlural: 'Companies' },
        validationErrors: [],
        onUpdate: jest.fn(),
      });
    const editableFieldNames = [
      'labelSingular',
      'labelPlural',
      'icon',
      'description',
    ];

    expect(editableFields.map(({ name }) => name)).toEqual(editableFieldNames);
    expect(Object.keys(values)).toEqual(editableFieldNames);
    expect(context).toEqual({
      doLabelsRenameApi: false,
      existingObjects: [
        expect.objectContaining({ nameSingular: person.nameSingular }),
      ],
    });
    expect(isAutoSaved).toBe(true);
  });

  it.each([
    { isLabelSyncedWithName: true, doLabelsRenameApi: true },
    { isLabelSyncedWithName: false, doLabelsRenameApi: false },
  ])(
    'should say whether new labels rename a custom object in the API ($doLabelsRenameApi)',
    ({ isLabelSyncedWithName, doLabelsRenameApi }) => {
      const { context } = buildObjectSettingsFormAiIntegration({
        objectMetadataItems: [company],
        existingObject: {
          id: 'custom-object-id',
          isCustom: true,
          isLabelSyncedWithName,
        },
        values: {},
        validationErrors: [],
        onUpdate: jest.fn(),
      });

      expect(context).toMatchObject({ doLabelsRenameApi });
    },
  );

  it('should turn an update into form values', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({
      labelSingular: 'sales contract',
      labelPlural: 'sales contracts',
      icon: 'IconFileText',
      color: 'blue',
      description: null,
      skipNameField: 'true',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      labelSingular: 'Sales contract',
      labelPlural: 'Sales contracts',
      icon: 'IconFileText',
      color: 'blue',
      description: null,
      skipNameField: true,
    });
  });

  it('should cut a label to the length the form accepts', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({ labelSingular: 'A'.repeat(100) });

    expect(onUpdate).toHaveBeenCalledWith({ labelSingular: 'A'.repeat(63) });
  });

  it('should leave out what it cannot use', () => {
    const onUpdate = jest.fn();

    buildIntegration(onUpdate).onUpdate({ color: 'magenta', icon: null });

    expect(onUpdate).toHaveBeenCalledWith({});
  });
});
