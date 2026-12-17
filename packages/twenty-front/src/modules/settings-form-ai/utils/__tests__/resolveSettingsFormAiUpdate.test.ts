import { type SettingsFormAiEditableField } from 'twenty-shared/ai';

import { resolveSettingsFormAiUpdate } from '@/settings-form-ai/utils/resolveSettingsFormAiUpdate';

const EDITABLE_FIELDS: SettingsFormAiEditableField[] = [
  { name: 'expression', label: 'Condition', type: 'TEXT', isNullable: false },
  {
    name: 'errorFieldMetadataId',
    label: 'Show on',
    type: 'SELECT',
    isNullable: true,
    options: [{ value: 'amount-id', label: 'Amount' }],
  },
];

const VALUES = { expression: 'true', errorFieldMetadataId: null };

describe('resolveSettingsFormAiUpdate', () => {
  it('should compare list values by content', () => {
    const editableFields: SettingsFormAiEditableField[] = [
      { name: 'options', label: 'Options', type: 'LIST', isNullable: false },
    ];
    const knownOptions = [{ label: 'Won', color: 'green' }];

    const resolveOptions = (currentOptions: typeof knownOptions) =>
      resolveSettingsFormAiUpdate({
        update: { options: [{ label: 'Lost', color: 'red' }] },
        editableFields,
        currentValues: { options: currentOptions },
        valuesKnownToAssistant: { options: knownOptions },
        resolveIconName: (iconName) => iconName,
      }).outcomes[0].status;

    expect(resolveOptions([{ label: 'Won', color: 'green' }])).toBe('APPLIED');
    expect(resolveOptions([{ label: 'Won', color: 'red' }])).toBe(
      'REJECTED_EDITED_BY_USER',
    );
  });

  it('should leave out a value the form does not accept', () => {
    const { appliedValues, outcomes } = resolveSettingsFormAiUpdate({
      update: { expression: '', errorFieldMetadataId: 'amount-id' },
      editableFields: EDITABLE_FIELDS,
      currentValues: VALUES,
      valuesKnownToAssistant: VALUES,
      resolveIconName: (iconName) => iconName,
      isValueAccepted: (fieldName, update) => update[fieldName] !== '',
    });

    expect(appliedValues).toEqual({ errorFieldMetadataId: 'amount-id' });
    expect(outcomes.map(({ status }) => status)).toEqual([
      'REJECTED_BY_FORM',
      'APPLIED',
    ]);
  });

  it('should judge a value without the ones the person changed since', () => {
    const { outcomes } = resolveSettingsFormAiUpdate({
      update: { expression: 'false', errorFieldMetadataId: 'amount-id' },
      editableFields: EDITABLE_FIELDS,
      currentValues: { ...VALUES, expression: 'typed' },
      valuesKnownToAssistant: VALUES,
      resolveIconName: (iconName) => iconName,
      isValueAccepted: (_fieldName, update) => update.expression === 'false',
    });

    expect(outcomes.map(({ status }) => status)).toEqual([
      'REJECTED_EDITED_BY_USER',
      'REJECTED_BY_FORM',
    ]);
  });

  it('should apply values to fields the person did not change', () => {
    expect(
      resolveSettingsFormAiUpdate({
        update: { expression: 'false', errorFieldMetadataId: 'amount-id' },
        editableFields: EDITABLE_FIELDS,
        currentValues: VALUES,
        valuesKnownToAssistant: VALUES,
        resolveIconName: (iconName) => iconName,
      }),
    ).toEqual({
      appliedValues: { expression: 'false', errorFieldMetadataId: 'amount-id' },
      outcomes: [
        { fieldName: 'expression', label: 'Condition', status: 'APPLIED' },
        {
          fieldName: 'errorFieldMetadataId',
          label: 'Show on',
          status: 'APPLIED',
        },
      ],
    });
  });

  it('should keep a value the person changed since the assistant read it', () => {
    expect(
      resolveSettingsFormAiUpdate({
        update: { expression: 'false' },
        editableFields: EDITABLE_FIELDS,
        currentValues: { ...VALUES, expression: 'typed' },
        valuesKnownToAssistant: VALUES,
        resolveIconName: (iconName) => iconName,
      }),
    ).toEqual({
      appliedValues: {},
      outcomes: [
        {
          fieldName: 'expression',
          label: 'Condition',
          status: 'REJECTED_EDITED_BY_USER',
        },
      ],
    });
  });

  it('should apply the closest real icon to a name that does not exist', () => {
    const iconFields: SettingsFormAiEditableField[] = [
      { name: 'icon', label: 'Icon', type: 'ICON', isNullable: false },
    ];
    const iconValues = { icon: 'IconListCheck' };

    expect(
      resolveSettingsFormAiUpdate({
        update: { icon: 'IconWorldGlobe' },
        editableFields: iconFields,
        currentValues: iconValues,
        valuesKnownToAssistant: iconValues,
        resolveIconName: () => 'IconWorld',
      }).appliedValues,
    ).toEqual({ icon: 'IconWorld' });
  });

  it('should keep the current icon when no real icon is close', () => {
    const iconFields: SettingsFormAiEditableField[] = [
      { name: 'icon', label: 'Icon', type: 'ICON', isNullable: false },
    ];
    const iconValues = { icon: 'IconListCheck' };

    expect(
      resolveSettingsFormAiUpdate({
        update: { icon: 'IconMadeUp' },
        editableFields: iconFields,
        currentValues: iconValues,
        valuesKnownToAssistant: iconValues,
        resolveIconName: () => null,
      }),
    ).toEqual({
      appliedValues: {},
      outcomes: [
        { fieldName: 'icon', label: 'Icon', status: 'REJECTED_UNKNOWN_ICON' },
      ],
    });
  });
});
