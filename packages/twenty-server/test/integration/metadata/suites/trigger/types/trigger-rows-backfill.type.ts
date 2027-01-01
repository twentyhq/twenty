export type TriggerRowsBackfillResult = {
  insertedTriggerCountByWorkspaceId: Map<string, number>;
};

export type TriggerRowsBackfill<
  TBackfillResult extends TriggerRowsBackfillResult = TriggerRowsBackfillResult,
> = (queryable: typeof globalThis.testDataSource) => Promise<TBackfillResult>;
