export type ProposalField = {
  name: string;
  label: string;
  value: string;
  rawValue: unknown;
  // Cleared or left empty: shown explicitly, since approving still applies it
  isEmpty: boolean;
};
