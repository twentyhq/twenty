import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { pasteLabelsIntoSelectOptions } from '@/settings/data-model/fields/forms/select/utils/pasteLabelsIntoSelectOptions';

const options: FieldMetadataItemOption[] = [
  { id: 'new', label: 'New', value: 'NEW', color: 'green', position: 0 },
  { id: 'won', label: 'Won', value: 'WON', color: 'blue', position: 1 },
];

const toLabelsAndValues = (pastedOptions: FieldMetadataItemOption[]) =>
  pastedOptions.map(({ label, value }) => [label, value]);

describe('pasteLabelsIntoSelectOptions', () => {
  it('adds one option per label after the option pasted into', () => {
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['Contacted', 'Qualified'],
      shouldReplaceLabel: false,
      isApiValueReadOnly: false,
    });

    expect(toLabelsAndValues(result.options)).toEqual([
      ['New', 'NEW'],
      ['Contacted', 'CONTACTED'],
      ['Qualified', 'QUALIFIED'],
      ['Won', 'WON'],
    ]);
    expect(result.lastNewOptionId).toBe(result.options[2].id);
  });

  it('renames the option with the first label when its label is replaced', () => {
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['Lead', 'Contacted'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(toLabelsAndValues(result.options)).toEqual([
      ['Lead', 'LEAD'],
      ['Contacted', 'CONTACTED'],
      ['Won', 'WON'],
    ]);
    expect(result.options[0].id).toBe('new');
  });

  it('never renames the option to a label another option already uses', () => {
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['Won', 'Lost'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(toLabelsAndValues(result.options)).toEqual([
      ['Lost', 'LOST'],
      ['Won', 'WON'],
    ]);
    expect(result.lastNewOptionId).toBeUndefined();
  });

  it('keeps a read-only API value when the label is replaced', () => {
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['Lead', 'Contacted'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: true,
    });

    expect(toLabelsAndValues(result.options)[0]).toEqual(['Lead', 'NEW']);
  });
});
