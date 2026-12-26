// What a run can hand work to, and how it starts the run that does it
export type AgentRunDelegation = {
  agents: { id: string; label: string; description: string | null }[];
  // resolves once the run is queued; throws when it cannot start
  startRun: (input: {
    agentId: string;
    prompt: string;
  }) => Promise<{ runId: string; threadId: string }>;
};
