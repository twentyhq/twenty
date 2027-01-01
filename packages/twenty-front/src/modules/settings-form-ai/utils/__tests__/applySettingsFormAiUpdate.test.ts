import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
} from 'twenty-shared/ai';

import { applySettingsFormAiUpdate } from '@/settings-form-ai/utils/applySettingsFormAiUpdate';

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

const ICON_FIELDS: SettingsFormAiEditableField[] = [
  { name: 'icon', label: 'Icon', type: 'ICON', isNullable: false },
];

const ICON_VALUES = { icon: 'IconListCheck' };

const applyUpdate = ({
  update,
  editableFields = EDITABLE_FIELDS,
  currentEditableFields = editableFields,
  valuesKnownToAssistant = VALUES,
  currentValues = valuesKnownToAssistant,
  resolveIconName = (iconName) => iconName,
  isValueAccepted = () => true,
}: {
  update: SettingsFormAiForm['values'];
  editableFields?: SettingsFormAiEditableField[];
  currentEditableFields?: SettingsFormAiEditableField[];
  valuesKnownToAssistant?: SettingsFormAiForm['values'];
  currentValues?: SettingsFormAiForm['values'];
  resolveIconName?: (requestedIconName: string) => string | null;
  isValueAccepted?: (fieldName: string) => boolean;
}) => {
  const onUpdate = jest.fn((values: SettingsFormAiForm['values']) => ({
    appliedFieldNames: Object.keys(values).filter(isValueAccepted),
  }));
  const outcomes = applySettingsFormAiUpdate({
    update,
    integration: {
      editableFields: currentEditableFields,
      values: currentValues,
      onUpdate,
    },
    formKnownToAssistant: { editableFields, values: valuesKnownToAssistant },
    resolveIconName,
  });

  return { outcomes, valuesGivenToForm: onUpdate.mock.calls[0][0] };
};

describe('applySettingsFormAiUpdate', () => {
  it('should apply values to fields the person did not change', () => {
    expect(
      applyUpdate({
        update: { expression: 'false', errorFieldMetadataId: 'amount-id' },
      }),
    ).toEqual({
      valuesGivenToForm: {
        expression: 'false',
        errorFieldMetadataId: 'amount-id',
      },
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

  it('should compare list values by content', () => {
    const knownOptions = [{ label: 'Won', color: 'green' }];

    const getOptionsStatus = (currentOptions: typeof knownOptions) =>
      applyUpdate({
        update: { options: [{ label: 'Lost', color: 'red' }] },
        editableFields: [
          {
            name: 'options',
            label: 'Options',
            type: 'LIST',
            isNullable: false,
          },
        ],
        valuesKnownToAssistant: { options: knownOptions },
        currentValues: { options: currentOptions },
      }).outcomes[0].status;

    expect(getOptionsStatus([{ label: 'Won', color: 'green' }])).toBe(
      'APPLIED',
    );
    expect(getOptionsStatus([{ label: 'Won', color: 'red' }])).toBe(
      'REJECTED_EDITED_BY_USER',
    );
  });

  it('should report the values the form did not take', () => {
    const { outcomes } = applyUpdate({
      update: { expression: '', errorFieldMetadataId: 'amount-id' },
      isValueAccepted: (fieldName) => fieldName !== 'expression',
    });

    expect(outcomes.map(({ status }) => status)).toEqual([
      'REJECTED_BY_FORM',
      'APPLIED',
    ]);
  });

  it('should keep a value the person changed since the assistant read it', () => {
    const { outcomes, valuesGivenToForm } = applyUpdate({
      update: { expression: 'false', errorFieldMetadataId: 'amount-id' },
      currentValues: { ...VALUES, expression: 'typed' },
    });

    expect(valuesGivenToForm).toEqual({ errorFieldMetadataId: 'amount-id' });
    expect(outcomes.map(({ status }) => status)).toEqual([
      'REJECTED_EDITED_BY_USER',
      'APPLIED',
    ]);
  });

  it('should report a field that left the form since as refused', () => {
    expect(
      applyUpdate({
        update: { expression: 'false', errorFieldMetadataId: 'amount-id' },
        currentEditableFields: EDITABLE_FIELDS.slice(0, 1),
        currentValues: { expression: 'true' },
      }),
    ).toEqual({
      valuesGivenToForm: { expression: 'false' },
      outcomes: [
        { fieldName: 'expression', label: 'Condition', status: 'APPLIED' },
        {
          fieldName: 'errorFieldMetadataId',
          label: 'Show on',
          status: 'REJECTED_BY_FORM',
        },
      ],
    });
  });

  it('should apply the closest real icon to a name that does not exist', () => {
    expect(
      applyUpdate({
        update: { icon: 'IconWorldGlobe' },
        editableFields: ICON_FIELDS,
        valuesKnownToAssistant: ICON_VALUES,
        resolveIconName: () => 'IconWorld',
      }).valuesGivenToForm,
    ).toEqual({ icon: 'IconWorld' });
  });

  it('should keep the current icon when no real icon is close', () => {
    expect(
      applyUpdate({
        update: { icon: 'IconMadeUp' },
        editableFields: ICON_FIELDS,
        valuesKnownToAssistant: ICON_VALUES,
        resolveIconName: () => null,
      }),
    ).toEqual({
      valuesGivenToForm: {},
      outcomes: [
        { fieldName: 'icon', label: 'Icon', status: 'REJECTED_UNKNOWN_ICON' },
      ],
    });
  });
});
