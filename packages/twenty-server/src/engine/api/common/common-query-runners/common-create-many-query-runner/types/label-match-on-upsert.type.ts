export type LabelMatchOnUpsert = {
  labelFieldName: string;
  searchVectorFieldName: string | undefined;
  ambiguousLabels: string[];
  repeatedLabels: string[];
};
