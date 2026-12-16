import { createContext } from 'react';

export type RecordTableColumnAggregateFooterCellValue = {
  viewFieldId: string;
  fieldMetadataId: string;
  aggregate?: {
    aggregateValue: string;
    aggregateLabel: string | null;
    isLoading: boolean;
  };
};

export const RecordTableColumnAggregateFooterCellContext =
  createContext<RecordTableColumnAggregateFooterCellValue>(
    {} as RecordTableColumnAggregateFooterCellValue,
  );
