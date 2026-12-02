import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildIndexableSelectOptions } from '@/settings/data-model/indexes/utils/buildIndexableSelectOptions';
import { type FieldMetadataFormula } from 'twenty-shared/types';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const buildField = ({
  label,
  type = FieldMetadataType.NUMBER,
  formula = null,
}: {
  label: string;
  type?: FieldMetadataType;
  formula?: Partial<FieldMetadataFormula> | null;
}): FieldMetadataItem => ({
  id: label,
  universalIdentifier: label,
  name: label,
  label,
  type,
  formula,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const buildOptions = (indexableFields: FieldMetadataItem[]) =>
  buildIndexableSelectOptions({
    indexableFields,
    getIcon: () => undefined,
  }).map(({ label, disabled, description }) => ({
    label,
    disabled,
    description,
  }));

describe('buildIndexableSelectOptions', () => {
  it('should disable formulas computed on read and list them last', () => {
    expect(
      buildOptions([
        buildField({
          label: 'Amount on read',
          formula: { expression: 'price * 2', evaluation: 'QUERY_TIME' },
        }),
        buildField({
          label: 'Total on save',
          formula: { expression: 'price * 2', evaluation: 'WRITE_TIME' },
        }),
        buildField({
          label: 'Total in background',
          formula: { expression: 'price * 2', evaluation: 'STORED' },
        }),
        buildField({ label: 'Price' }),
      ]),
    ).toEqual([
      { label: 'Price', disabled: false, description: undefined },
      { label: 'Total in background', disabled: false, description: undefined },
      { label: 'Total on save', disabled: false, description: undefined },
      {
        label: 'Amount on read',
        disabled: true,
        description: 'Computed on read, so it has no stored value to index',
      },
    ]);
  });

  it('should treat a formula without an evaluation as computed on read', () => {
    expect(
      buildOptions([
        buildField({ label: 'Doubled', formula: { expression: 'price * 2' } }),
      ]),
    ).toEqual([
      {
        label: 'Doubled',
        disabled: true,
        description: 'Computed on read, so it has no stored value to index',
      },
    ]);
  });

  it('should disable every sub-field of a composite formula computed on read', () => {
    const options = buildOptions([
      buildField({
        label: 'Budget',
        type: FieldMetadataType.CURRENCY,
        formula: { expression: 'price * 2', evaluation: 'QUERY_TIME' },
      }),
    ]);

    expect(options.length).toBeGreaterThan(0);
    expect(options).toEqual(
      options.map(({ label }) => ({
        label,
        disabled: true,
        description: 'Computed on read, so it has no stored value to index',
      })),
    );
  });
});
