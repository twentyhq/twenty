type RecordSnapshot = Record<string, unknown>;

export type StoredFormulaSourceRecordChange = {
  recordId: string;
  properties: {
    before?: RecordSnapshot;
    after?: RecordSnapshot;
    updatedFields?: string[];
  };
};
