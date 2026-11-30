export type ProposalTarget =
  | { type: 'ids'; ids: string[] }
  | { type: 'filter'; filter: Record<string, unknown> };
