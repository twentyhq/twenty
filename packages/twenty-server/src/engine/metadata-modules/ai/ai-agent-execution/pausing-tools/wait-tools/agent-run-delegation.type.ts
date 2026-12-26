export type AgentRunDelegation = {
  agents: { id: string; label: string; description: string | null }[];
  // resolves once the run is queued; throws when it cannot start
  startRun: (input: {
    agentId: string;
    prompt: string;
  }) => Promise<{ runId: string; threadId: string }>;
};
