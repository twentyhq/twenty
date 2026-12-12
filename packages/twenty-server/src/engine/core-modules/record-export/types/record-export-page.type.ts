import { type CommonRelationsAggregatedValues } from 'src/engine/api/common/types/common-aggregated-values.type';
import { type CommonFindManyOutput } from 'src/engine/api/common/types/common-find-many-output.type';

export type RecordExportPage = {
  results: CommonFindManyOutput;
  relationAggregatedValues: CommonRelationsAggregatedValues;
};
