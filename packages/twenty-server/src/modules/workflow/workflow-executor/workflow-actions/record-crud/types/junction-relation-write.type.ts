export type JunctionRelationWrite = {
  fieldName: string;
  junctionObjectNameSingular: string;
  sourceJoinColumnName: string;
  junctionRecords: Record<string, unknown>[];
};
