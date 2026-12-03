export type StaleParentRecordKeys = {
  parentRecordIdsByJoinColumnName: Record<string, string[]>;
  afterRecordId?: string;
};
