import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { generateNewSelectOptionsFromLabels } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOptionsFromLabels';

const existingOptions: FieldMetadataItemOption[] = [
  { id: '1', label: 'New', value: 'NEW', color: 'green', position: 0 },
  {
    id: '2',
    label: 'In progress',
    value: 'IN_PROGRESS',
    color: 'blue',
    position: 1,
  },
];

describe('generateNewSelectOptionsFromLabels', () => {
  it('creates one option per label, positioned after the existing ones', () => {
    const { newOptions } = generateNewSelectOptionsFromLabels({
      options: existingOptions,
      labels: ['Qualified', 'Lost'],
    });

    expect(
      newOptions.map(({ label, value, position }) => ({
        label,
        value,
        position,
      })),
    ).toEqual([
      { label: 'Qualified', value: 'QUALIFIED', position: 2 },
      { label: 'Lost', value: 'LOST', position: 3 },
    ]);
  });

  it('skips blank labels and labels repeated in the list', () => {
    const { newOptions } = generateNewSelectOptionsFromLabels({
      options: existingOptions,
      labels: ['  Qualified ', '', 'qualified', '   '],
    });

    expect(newOptions.map(({ label }) => label)).toEqual(['Qualified']);
  });

  it('skips labels that match an existing option label or API value', () => {
    const { newOptions } = generateNewSelectOptionsFromLabels({
      options: existingOptions,
      labels: ['new', 'In-progress', 'Won'],
    });

    expect(newOptions.map(({ label }) => label)).toEqual(['Won']);
  });

  it('cuts labels longer than the maximum length', () => {
    const {
      newOptions: [newOption],
    } = generateNewSelectOptionsFromLabels({
      options: existingOptions,
      labels: ['a'.repeat(OPTION_VALUE_MAXIMUM_LENGTH + 10)],
    });

    expect(newOption.label).toHaveLength(OPTION_VALUE_MAXIMUM_LENGTH);
  });
});
