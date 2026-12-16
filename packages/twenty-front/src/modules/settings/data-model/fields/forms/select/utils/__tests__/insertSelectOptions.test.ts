import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { insertSelectOptions } from '@/settings/data-model/fields/forms/select/utils/insertSelectOptions';

const buildOption = ({
  id,
  position,
  isActive,
}: {
  id: string;
  position: number;
  isActive?: boolean;
}): FieldMetadataItemOption => ({
  id,
  label: id,
  value: id.toUpperCase(),
  color: 'green',
  position,
  ...(isActive === false ? { isActive } : {}),
});

const options = [
  buildOption({ id: 'new', position: 0 }),
  buildOption({ id: 'lost', position: 1, isActive: false }),
  buildOption({ id: 'won', position: 2 }),
];

describe('insertSelectOptions', () => {
  it('inserts after the given option and renumbers positions', () => {
    const result = insertSelectOptions({
      options,
      afterOptionId: 'new',
      newOptions: [
        buildOption({ id: 'contacted', position: 3 }),
        buildOption({ id: 'qualified', position: 4 }),
      ],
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
      newOptions: [buildOption({ id: 'contacted', position: 3 })],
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
      newOptions: [buildOption({ id: 'contacted', position: 3 })],
    });

    expect(result.map(({ id }) => id)).toEqual([
      'new',
      'won',
      'contacted',
      'lost',
    ]);
  });
});
