export type AgentRunDelegation = {
  agents: { id: string; label: string; description: string | null }[];
  startRun: (input: {
    agentId: string;
    input: string;
  }) => Promise<{ runId: string; threadId: string }>;
};
