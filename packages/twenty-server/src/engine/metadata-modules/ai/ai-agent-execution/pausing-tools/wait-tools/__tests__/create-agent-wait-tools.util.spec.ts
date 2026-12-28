import { createAgentWaitTools } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/create-agent-wait-tools.util';

describe('createAgentWaitTools', () => {
  it('refuses a second wait of the same execution so only one is pending', async () => {
    const tools = createAgentWaitTools();

    await expect(
      tools.wait_for_event.execute({
        objectName: 'company',
        action: 'updated',
      }),
    ).resolves.toMatchObject({ result: { status: 'pending' } });

    await expect(
      tools.wait_for_duration.execute({ durationInMinutes: 60 }),
    ).resolves.toMatchObject({ success: false });
  });

  it('only keeps a field filter on updates, where events report changed fields', async () => {
    const createdEventWait =
      await createAgentWaitTools().wait_for_event.execute({
        objectName: 'company',
        action: 'created',
        updatedFields: ['name'],
      });
    const updatedEventWait =
      await createAgentWaitTools().wait_for_event.execute({
        objectName: 'company',
        action: 'updated',
        updatedFields: ['name'],
      });

    expect(createdEventWait).toMatchObject({
      result: { wait: { type: 'EVENT', eventName: 'company.created' } },
    });
    expect(createdEventWait).not.toHaveProperty('result.wait.updatedFields');
    expect(updatedEventWait).toMatchObject({
      result: {
        wait: {
          type: 'EVENT',
          eventName: 'company.updated',
          updatedFields: ['name'],
        },
      },
    });
  });

  it('gives each execution its own wait', async () => {
    const firstExecutionTools = createAgentWaitTools();
    const secondExecutionTools = createAgentWaitTools();

    await firstExecutionTools.wait_for_duration.execute({
      durationInMinutes: 5,
    });

    await expect(
      secondExecutionTools.wait_for_duration.execute({ durationInMinutes: 5 }),
    ).resolves.toMatchObject({ result: { status: 'pending' } });
  });

  describe('run_agent', () => {
    const buildDelegation = (
      startRun = jest
        .fn()
        .mockResolvedValue({ runId: 'run-id', threadId: 'thread-id' }),
    ) => ({
      agents: [{ id: 'agent-id', label: 'Researcher', description: null }],
      startRun,
    });

    it('is only offered to a run that can delegate', () => {
      expect(createAgentWaitTools()).not.toHaveProperty('run_agent');
      expect(
        createAgentWaitTools({ delegation: buildDelegation() }),
      ).toHaveProperty('run_agent');
    });

    it('waits on the run it started, as the one wait of its execution', async () => {
      const delegation = buildDelegation();
      const tools = createAgentWaitTools({ delegation });

      await expect(
        tools.run_agent?.execute({ agentId: 'agent-id', input: 'Research' }),
      ).resolves.toMatchObject({
        result: { status: 'pending', wait: { type: 'RUN', runId: 'run-id' } },
      });
      await expect(
        tools.run_agent?.execute({ agentId: 'agent-id', input: 'Again' }),
      ).resolves.toMatchObject({ success: false });
      expect(delegation.startRun).toHaveBeenCalledTimes(1);
    });

    it('names the conversation to continue when given a key', async () => {
      const delegation = buildDelegation();

      await createAgentWaitTools({ delegation }).run_agent?.execute({
        agentId: 'agent-id',
        input: 'Two more',
        thread: { key: 'leads' },
      });

      expect(delegation.startRun).toHaveBeenCalledWith({
        agentId: 'agent-id',
        input: 'Two more',
        thread: { key: 'leads' },
      });
    });

    it('refuses an agent the run was not offered, without starting anything', async () => {
      const delegation = buildDelegation();

      await expect(
        createAgentWaitTools({ delegation }).run_agent?.execute({
          agentId: 'another-agent',
          input: 'Research',
        }),
      ).resolves.toMatchObject({ success: false });
      expect(delegation.startRun).not.toHaveBeenCalled();
    });

    it('reports a run that could not start and leaves the execution free to wait', async () => {
      const tools = createAgentWaitTools({
        delegation: buildDelegation(
          jest.fn().mockRejectedValue(new Error('queue down')),
        ),
      });

      await expect(
        tools.run_agent?.execute({ agentId: 'agent-id', input: 'Research' }),
      ).resolves.toMatchObject({
        success: false,
        error: 'The agent could not be started: queue down',
      });
      await expect(
        tools.wait_for_duration.execute({ durationInMinutes: 60 }),
      ).resolves.toMatchObject({ result: { status: 'pending' } });
    });
  });
});
