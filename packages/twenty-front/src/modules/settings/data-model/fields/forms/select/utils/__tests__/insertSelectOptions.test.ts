import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { insertSelectOptions } from '@/settings/data-model/fields/forms/select/utils/insertSelectOptions';

const buildOption = (
  id: string,
  position: number,
  isActive?: boolean,
): FieldMetadataItemOption => ({
  id,
  label: id,
  value: id.toUpperCase(),
  color: 'green',
  position,
  ...(isActive === false ? { isActive } : {}),
});

const options = [
  buildOption('new', 0),
  buildOption('lost', 1, false),
  buildOption('won', 2),
];

describe('insertSelectOptions', () => {
  it('inserts after the given option and renumbers positions', () => {
    const result = insertSelectOptions({
      options,
      afterOptionId: 'new',
      newOptions: [buildOption('contacted', 3), buildOption('qualified', 4)],
    });

    expect(result.map(({ id, position }) => [id, position])).toEqual([
      ['new', 0],
      ['contacted', 1],
      ['qualified', 2],
      ['won', 3],
      ['lost', 4],
    ]);
  });

  it('keeps inactive options after the active ones', () => {
    const result = insertSelectOptions({
      options,
      afterOptionId: 'won',
      newOptions: [buildOption('contacted', 3)],
    });

    expect(result.map(({ id }) => id)).toEqual([
      'new',
      'won',
      'contacted',
      'lost',
    ]);
  });

  it('appends after the active options when no option is given', () => {
    const result = insertSelectOptions({
      options,
      newOptions: [buildOption('contacted', 3)],
    });

    expect(result.map(({ id }) => id)).toEqual([
      'new',
      'won',
      'contacted',
      'lost',
    ]);
  });
});
