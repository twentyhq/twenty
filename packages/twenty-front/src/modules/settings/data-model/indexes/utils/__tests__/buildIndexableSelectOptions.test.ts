import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { buildIndexableSelectOptions } from '@/settings/data-model/indexes/utils/buildIndexableSelectOptions';
import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const buildNumberField = (
  label: string,
  evaluation?: FieldMetadataFormulaEvaluation,
) =>
  ({
    id: label,
    name: label,
    label,
    type: FieldMetadataType.NUMBER,
    formula: evaluation ? { expression: 'price * 2', evaluation } : null,
  }) as FieldMetadataItem;

describe('buildIndexableSelectOptions', () => {
  it('should disable formulas computed on read and list them last', () => {
    const options = buildIndexableSelectOptions({
      indexableFields: [
        buildNumberField('Amount on read', 'QUERY_TIME'),
        buildNumberField('Total on save', 'WRITE_TIME'),
        buildNumberField('Total in background', 'STORED'),
        buildNumberField('Price'),
      ],
      getIcon: () => undefined,
      computedOnReadFormulaDescription: 'Computed on read',
    });

    expect(
      options.map(({ label, disabled, description }) => ({
        label,
        disabled,
        description,
      })),
    ).toEqual([
      { label: 'Price', disabled: false, description: undefined },
      { label: 'Total in background', disabled: false, description: undefined },
      { label: 'Total on save', disabled: false, description: undefined },
      {
        label: 'Amount on read',
        disabled: true,
        description: 'Computed on read',
      },
    ]);
  });
});
