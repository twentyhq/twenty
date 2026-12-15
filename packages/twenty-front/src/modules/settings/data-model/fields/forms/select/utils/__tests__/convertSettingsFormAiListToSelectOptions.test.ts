import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { convertSettingsFormAiListToSelectOptions } from '@/settings/data-model/fields/forms/select/utils/convertSettingsFormAiListToSelectOptions';

const WON_OPTION: FieldMetadataItemOption = {
  id: 'won-id',
  label: 'Won',
  value: 'WON',
  color: 'green',
  position: 0,
};

describe('convertSettingsFormAiListToSelectOptions', () => {
  it('should keep an existing option the list names and add the new ones', () => {
    const options = convertSettingsFormAiListToSelectOptions({
      items: [{ label: 'Lost' }, { label: 'won' }],
      currentOptions: [WON_OPTION],
      isDefaultOptionValue: () => false,
    });

    expect(
      options.map(({ label, value, position }) => ({ label, value, position })),
    ).toEqual([
      { label: 'Lost', value: 'LOST', position: 0 },
      { label: 'Won', value: 'WON', position: 1 },
    ]);
    expect(options[1].id).toBe('won-id');
  });

  it('should apply the colors the list sets', () => {
    const [option] = convertSettingsFormAiListToSelectOptions({
      items: [{ label: 'Won', color: 'red' }],
      currentOptions: [WON_OPTION],
      isDefaultOptionValue: () => false,
    });

    expect(option.color).toBe('red');
  });

  it('should ignore a color that is not a tag color', () => {
    const [option] = convertSettingsFormAiListToSelectOptions({
      items: [{ label: 'Won', color: 'chartreuse' }],
      currentOptions: [WON_OPTION],
      isDefaultOptionValue: () => false,
    });

    expect(option.color).toBe('green');
  });

  it('should rename the option the value points to', () => {
    const options = convertSettingsFormAiListToSelectOptions({
      items: [{ label: 'Signed', value: 'WON' }],
      currentOptions: [WON_OPTION],
      isDefaultOptionValue: () => false,
    });

    expect(options).toEqual([{ ...WON_OPTION, label: 'Signed' }]);
  });
});
