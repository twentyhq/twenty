import { type DataSource } from 'typeorm';

export type QueryPlanNode = {
  'Node Type': string;
  'Relation Name'?: string;
  'Index Name'?: string;
  'Index Cond'?: string;
  'Recheck Cond'?: string;
  Filter?: string;
  Plans?: QueryPlanNode[];
};

const flattenPlan = (node: QueryPlanNode): QueryPlanNode[] => [
  node,
  ...(node.Plans ?? []).flatMap(flattenPlan),
];

export const explainQueryPlanNodesWithSeqScansDisabled = async ({
  dataSource,
  query,
  parameters,
}: {
  dataSource: DataSource;
  query: string;
  parameters?: unknown[];
}): Promise<QueryPlanNode[]> =>
  dataSource.transaction(async (manager) => {
    await manager.query('SET LOCAL enable_seqscan = off');

    const [explainRow]: { 'QUERY PLAN': { Plan: QueryPlanNode }[] }[] =
      await manager.query(`EXPLAIN (FORMAT JSON) ${query}`, parameters);

    return flattenPlan(explainRow['QUERY PLAN'][0].Plan);
  });
