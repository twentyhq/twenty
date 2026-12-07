export type FollowUpPlannerAction = {
  owner: string;
  tool: string;
  arguments: Record<string, unknown>;
  summary: string;
  evidence?: string;
};
