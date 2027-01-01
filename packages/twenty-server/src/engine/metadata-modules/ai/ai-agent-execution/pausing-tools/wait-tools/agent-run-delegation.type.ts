export type AgentRunDelegation = {
  agents: { id: string; label: string; description: string | null }[];
  startRun: (input: {
    agentId: string;
    input: string;
    // names a conversation of the delegating one, which runs given the same key continue
    thread?: { key: string };
  }) => Promise<{ runId: string; threadId: string }>;
};
