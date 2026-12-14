import { convertDashboardSelectFilterToRecordFilterOrThrow } from '@/page-layout/dashboard-filters/utils/convertDashboardSelectFilterToRecordFilterOrThrow';
import { ViewFilterOperand } from '~/generated-metadata/graphql';

const stageFilter = {
  id: 'stage-filter',
  label: 'Stage',
  fieldMetadataId: 'stage',
};

describe('convertDashboardSelectFilterToRecordFilterOrThrow', () => {
  it('reads the chosen options on the source field', () => {
    expect(
      convertDashboardSelectFilterToRecordFilterOrThrow({
        ...stageFilter,
        defaultValue: {
          operand: ViewFilterOperand.IS_NOT,
          value: '["PROPOSAL","NEGOTIATION"]',
        },
      }),
    ).toEqual({
      id: 'stage-filter',
      fieldMetadataId: 'stage',
      label: 'Stage',
      operand: ViewFilterOperand.IS_NOT,
      value: '["PROPOSAL","NEGOTIATION"]',
      displayValue: '["PROPOSAL","NEGOTIATION"]',
      type: 'SELECT',
    });
  });

  it('returns nothing without a chosen option', () => {
    expect(
      convertDashboardSelectFilterToRecordFilterOrThrow({
        ...stageFilter,
        defaultValue: { operand: ViewFilterOperand.IS, value: '' },
      }),
    ).toBeUndefined();
  });

  it('throws without a source field', () => {
    expect(() =>
      convertDashboardSelectFilterToRecordFilterOrThrow({
        ...stageFilter,
        fieldMetadataId: null,
        defaultValue: { operand: ViewFilterOperand.IS, value: '["PROPOSAL"]' },
      }),
    ).toThrow('A select filter requires a source field');
  });
});
