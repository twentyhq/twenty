type RecordSnapshot = Record<string, unknown>;

// What a record event, or a write that emits none, says about a record a stored formula may read
export type StoredFormulaSourceRecordChange = {
  recordId: string;
  properties: {
    before?: RecordSnapshot;
    after?: RecordSnapshot;
    updatedFields?: string[];
  };
};
