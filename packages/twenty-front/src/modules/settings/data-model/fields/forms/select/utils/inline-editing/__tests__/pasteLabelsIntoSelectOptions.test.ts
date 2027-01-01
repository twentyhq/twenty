import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { pasteLabelsIntoSelectOptions } from '@/settings/data-model/fields/forms/select/utils/inline-editing/pasteLabelsIntoSelectOptions';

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

  it.each([
    ['its label', { ...options[1] }, 'won'],
    [
      'its custom API value',
      { ...options[1], value: 'CLOSED_WON' },
      'Closed won',
    ],
  ])(
    'keeps the option when the pasted list contains %s',
    (_, pastedIntoOption, ownLabel) => {
      const result = pasteLabelsIntoSelectOptions({
        options: [options[0], pastedIntoOption],
        optionId: 'won',
        labels: ['Lead', 'New', ownLabel, 'Lost'],
        shouldReplaceLabel: true,
        isApiValueReadOnly: false,
      });

      expect(toLabelsAndValues(result.options)).toEqual([
        ['New', 'NEW'],
        ['Won', pastedIntoOption.value],
        ['Lead', 'LEAD'],
        ['Lost', 'LOST'],
      ]);
      expect(result.options[1]).toEqual(pastedIntoOption);
    },
  );

  it('fills an empty option when a pasted line has no valid API value', () => {
    const result = pasteLabelsIntoSelectOptions({
      options: [{ ...options[0], label: '', value: '' }],
      optionId: 'new',
      labels: ['---', 'Lead'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(toLabelsAndValues(result.options)).toEqual([['Lead', 'LEAD']]);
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

  it('skips invalid values before and after the first usable replacement', () => {
    const longNumber = '1'.repeat(63);
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['✅', 'Won', 'Open', '-4 weeks', longNumber, 'Closed'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(result.invalidLabels).toEqual(['✅', '-4 weeks', longNumber]);
    expect(toLabelsAndValues(result.options)).toEqual([
      ['Open', 'OPEN'],
      ['Closed', 'CLOSED'],
      ['Won', 'WON'],
    ]);
    expect(result.options[0].id).toBe('new');
  });

  it('checks the API value kept on a custom option when pasting', () => {
    const result = pasteLabelsIntoSelectOptions({
      options: [{ ...options[0], value: 'START' }],
      optionId: 'new',
      labels: ['✅', 'Open'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(result.invalidLabels).toEqual([]);
    expect(toLabelsAndValues(result.options)).toEqual([
      ['✅', 'START'],
      ['Open', 'OPEN'],
    ]);
  });

  it('still checks other rows when the current value is duplicated during editing', () => {
    const result = pasteLabelsIntoSelectOptions({
      options: [options[0], { ...options[1], value: 'NEW' }],
      optionId: 'new',
      labels: ['New!', 'Open'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(toLabelsAndValues(result.options)).toEqual([
      ['New', 'NEW'],
      ['Open', 'OPEN'],
      ['Won', 'NEW'],
    ]);
  });

  it('leaves the list untouched when every line is invalid or already taken', () => {
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: ['---', 'Won'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(result.options).toEqual(options);
    expect(result.invalidLabels).toEqual(['---']);
    expect(result.lastNewOptionId).toBeUndefined();
  });

  it('keeps pasted order and skips duplicate values across a large list', () => {
    const labels = Array.from({ length: 500 }, (_, index) => `Region ${index}`);
    const result = pasteLabelsIntoSelectOptions({
      options,
      optionId: 'new',
      labels: [...labels, 'Region-0', 'Region-499', 'WON'],
      shouldReplaceLabel: true,
      isApiValueReadOnly: false,
    });

    expect(result.options.map(({ label }) => label)).toEqual([
      ...labels,
      'Won',
    ]);
    expect(result.lastNewOptionId).toBe(result.options[499].id);
  });
});
