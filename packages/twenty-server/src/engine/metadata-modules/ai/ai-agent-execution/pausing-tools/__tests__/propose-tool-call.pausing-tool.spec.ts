import { PUBLISH_FRONT_COMPONENT_TOOL_NAME } from 'twenty-shared/ai';

import { PROPOSE_TOOL_CALL_PAUSING_TOOL } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';

const RECORD_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const INPUT = {
  toolName: 'update_one_opportunity',
  arguments: { id: RECORD_ID, stage: 'WON' },
  summary: 'Move the Acme renewal to won',
};

const PROPOSAL = {
  ...INPUT,
  toolLabel: 'Update Opportunity',
  template: 'recordUpdate',
  objectNameSingular: 'opportunity',
  recordId: RECORD_ID,
  currentValues: { stage: 'PROPOSAL' },
};

const PENDING_OUTPUT = {
  success: true,
  result: { status: 'pending', proposal: PROPOSAL },
};

const parseCall = (pendingToolOutput: unknown = PENDING_OUTPUT) => {
  const call = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(
    INPUT,
    pendingToolOutput,
  );

  if (call === null) {
    throw new Error('Expected the call to parse');
  }

  return call;
};

const buildFoundRecordOutput = (record: Record<string, unknown>) => ({
  success: true,
  message: 'Found 1 opportunity records',
  result: { records: [record] },
});

describe('PROPOSE_TOOL_CALL_PAUSING_TOOL', () => {
  it.each([
    {
      template: 'frontComponent',
      toolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME,
    },
    { template: 'frontComponent', toolName: 'save_snapshot' },
    { template: 'generic', toolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME },
  ] as const)(
    'keeps the proposed revision for $template/$toolName when approval supplies another draft and checksum',
    async ({ template, toolName }) => {
      const proposal = {
        toolName,
        toolLabel: 'Save component',
        summary: 'Save the reviewed component',
        template,
        arguments: { draftId: RECORD_ID, checksum: 'reviewed-checksum' },
      };
      const call = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(proposal, {
        success: true,
        result: { status: 'pending', proposal },
      });
      const executeTool = jest
        .fn()
        .mockResolvedValue({ success: true, message: 'Saved' });

      await call!.complete({
        output: {
          decision: 'approve',
          arguments: { draftId: 'another-draft', checksum: 'another-checksum' },
        },
        context: { executeTool },
      });

      expect(executeTool).toHaveBeenCalledTimes(1);
      expect(executeTool).toHaveBeenCalledWith({
        toolName,
        args: proposal.arguments,
      });
    },
  );

  it.each([
    ['an unknown decision', { decision: 'maybe' }],
    [
      'arguments that are not an object',
      { decision: 'approve', arguments: 'x' },
    ],
  ])('refuses %s', (_description, output) => {
    expect(parseCall().validate(output)).toMatchObject({ isValid: false });
  });

  it('runs the edited call on the proposed record once the record is unchanged', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(buildFoundRecordOutput({ stage: 'PROPOSAL' }))
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated opportunity',
        result: { id: RECORD_ID, stage: 'NEGOTIATION' },
      });

    const completion = await parseCall().complete({
      output: {
        decision: 'approve',
        arguments: { id: 'another-record', stage: 'NEGOTIATION' },
      },
      context: { executeTool },
    });

    expect(executeTool).toHaveBeenNthCalledWith(1, {
      toolName: 'find_one_opportunity',
      args: { id: RECORD_ID, select: ['stage'] },
    });
    expect(executeTool).toHaveBeenNthCalledWith(2, {
      toolName: 'update_one_opportunity',
      args: { id: RECORD_ID, stage: 'NEGOTIATION' },
    });
    expect(completion.toolResult).toMatchObject({
      success: true,
      result: {
        status: 'approved',
        proposal: { arguments: { id: RECORD_ID, stage: 'NEGOTIATION' } },
        output: { id: RECORD_ID, stage: 'NEGOTIATION' },
      },
    });
    expect(completion.answerText).toBe(
      'Approve "Move the Acme renewal to won".',
    );
  });

  it('keeps the record references of the approved call', async () => {
    const recordReference = {
      objectNameSingular: 'opportunity',
      recordId: RECORD_ID,
      displayName: 'Acme renewal',
      chatReference: `[[record:opportunity:${RECORD_ID}:Acme renewal]]`,
    };
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(buildFoundRecordOutput({ stage: 'PROPOSAL' }))
      .mockResolvedValueOnce({
        success: true,
        message: 'Updated opportunity',
        result: { id: RECORD_ID, stage: 'WON' },
        recordReferences: [recordReference],
      });

    const completion = await parseCall().complete({
      output: { decision: 'approve' },
      context: { executeTool },
    });

    expect(completion.toolResult).toMatchObject({
      success: true,
      recordReferences: [recordReference],
    });
  });

  it('runs nothing when the record changed since the call was proposed', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(buildFoundRecordOutput({ stage: 'LOST' }));

    const completion = await parseCall().complete({
      output: { decision: 'approve' },
      context: { executeTool },
    });

    expect(executeTool).toHaveBeenCalledTimes(1);
    expect(completion.toolResult).toMatchObject({
      success: false,
      result: {
        status: 'conflict',
        output: { latestValues: { stage: 'LOST' } },
      },
    });
  });

  it('refuses an approved update that changes a field it did not propose', () => {
    expect(
      parseCall().validate({
        decision: 'approve',
        arguments: { id: RECORD_ID, stage: 'WON', amount: 0 },
      }),
    ).toMatchObject({ isValid: false });
  });

  it('runs nothing when the record cannot be read again', async () => {
    const executeTool = jest.fn().mockResolvedValueOnce({
      success: false,
      message: 'Failed to find opportunity records',
      error: 'Permission denied',
    });

    const completion = await parseCall().complete({
      output: { decision: 'approve' },
      context: { executeTool },
    });

    expect(executeTool).toHaveBeenCalledTimes(1);
    expect(completion.toolResult).toMatchObject({
      success: false,
      result: { status: 'failed', error: 'Permission denied' },
    });
  });

  it('reports a failed call with its error', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(buildFoundRecordOutput({ stage: 'PROPOSAL' }))
      .mockResolvedValueOnce({
        success: false,
        message: 'Failed to update',
        error: 'Permission denied',
      });

    const completion = await parseCall().complete({
      output: { decision: 'approve' },
      context: { executeTool },
    });

    expect(completion.toolResult).toMatchObject({
      success: false,
      result: { status: 'failed', error: 'Permission denied' },
    });
  });

  it('passes the feedback of a rejection back without running anything', async () => {
    const executeTool = jest.fn();

    const completion = await parseCall().complete({
      output: { decision: 'reject', feedback: ' Wait for the signed quote ' },
      context: { executeTool },
    });

    expect(executeTool).not.toHaveBeenCalled();
    expect(completion.toolResult).toMatchObject({
      success: true,
      message:
        'The user rejected the call with this feedback: Wait for the signed quote',
      result: { status: 'rejected', feedback: 'Wait for the signed quote' },
    });
    expect(completion.answerText).toBe(
      'Reject "Move the Acme renewal to won": Wait for the signed quote',
    );
  });

  it('runs nothing when the resolved proposal cannot be read back', async () => {
    const executeTool = jest.fn();

    const completion = await parseCall(null).complete({
      output: { decision: 'approve', feedback: 'Use the new quote' },
      context: { executeTool },
    });

    expect(executeTool).not.toHaveBeenCalled();
    expect(completion.toolResult).toMatchObject({
      success: false,
      result: {
        status: 'failed',
        proposal: { template: 'generic' },
        feedback: 'Use the new quote',
      },
    });
  });

  it('can still reject a call whose proposal cannot be read back', async () => {
    const completion = await parseCall(null).complete({
      output: { decision: 'reject' },
      context: { executeTool: jest.fn() },
    });

    expect(completion.toolResult).toMatchObject({
      result: { status: 'rejected' },
    });
  });

  it('passes the feedback given with an approval on to the agent', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(buildFoundRecordOutput({ stage: 'PROPOSAL' }))
      .mockResolvedValueOnce({ success: true, message: 'Updated' });

    const completion = await parseCall().complete({
      output: { decision: 'approve', feedback: ' Tell the account owner ' },
      context: { executeTool },
    });

    expect(completion.toolResult).toMatchObject({
      message:
        'The user approved the call. Updated The user added: Tell the account owner',
      result: { status: 'approved', feedback: 'Tell the account owner' },
    });
    expect(completion.answerText).toBe(
      'Approve "Move the Acme renewal to won": Tell the account owner',
    );
  });

  it('tells the agent a call left by a new message was cancelled, not approved', () => {
    const skippedToolResult = parseCall().toSkippedToolResult();

    expect(skippedToolResult).toMatchObject({
      result: { status: 'skipped', proposal: PROPOSAL },
    });
    expect(skippedToolResult.message).toContain(
      'The user cancelled the proposed call',
    );
    expect(skippedToolResult.message).toContain('not an approval');
  });

  describe('in a batch', () => {
    it('queues an approval without running anything', () => {
      const queuedCompletion = parseCall().queue?.toQueuedCompletion({
        decision: 'approve',
      });

      expect(queuedCompletion).toMatchObject({
        toolResult: { result: { status: 'queued', proposal: PROPOSAL } },
        answerText: 'Approve "Move the Acme renewal to won".',
      });
    });

    it('does not queue a rejection, which runs nothing', () => {
      expect(
        parseCall().queue?.toQueuedCompletion({ decision: 'reject' }),
      ).toBeUndefined();
    });

    it('does not queue an approval whose proposal cannot be read back, since it can never run', () => {
      expect(
        parseCall(null).queue?.toQueuedCompletion({ decision: 'approve' }),
      ).toBeUndefined();
    });

    it('reads the proposal back from a queued card when the approval runs', async () => {
      const queuedCall = parseCall({
        success: true,
        result: { status: 'queued', proposal: PROPOSAL },
      });
      const executeTool = jest
        .fn()
        .mockResolvedValueOnce(
          buildFoundRecordOutput({ id: RECORD_ID, stage: 'PROPOSAL' }),
        )
        .mockResolvedValueOnce({ success: true, message: 'Updated' });

      const completion = await queuedCall.complete({
        output: { decision: 'approve' },
        context: { executeTool },
      });

      expect(executeTool).toHaveBeenLastCalledWith({
        toolName: 'update_one_opportunity',
        args: { id: RECORD_ID, stage: 'WON' },
      });
      expect(completion.toolResult).toMatchObject({
        result: { status: 'approved' },
      });
    });

    it('tells the agent a queued approval cancelled before it ran was not run', () => {
      const cancelledToolResult = parseCall({
        success: true,
        result: { status: 'queued', proposal: PROPOSAL },
      }).queue?.toCancelledQueuedToolResult();

      expect(cancelledToolResult).toMatchObject({
        result: { status: 'skipped', proposal: PROPOSAL },
      });
      expect(cancelledToolResult?.message).toContain('approved this call');
      expect(cancelledToolResult?.message).toContain('not run');
    });
  });

  describe('an email', () => {
    const EMAIL_INPUT = {
      toolName: 'send_email',
      arguments: {
        recipients: { to: 'tim@apple.dev', cc: '', bcc: '' },
        subject: 'Renewal',
        body: { type: 'doc', content: [] },
        connectedAccountId: '20202020-0f8a-4f3e-9c1b-7a2d4e6f8a01',
      },
      summary: 'Follow up on the renewal',
    };

    const parseEmailCall = () => {
      const call = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(EMAIL_INPUT, {
        success: true,
        result: {
          status: 'pending',
          proposal: {
            ...EMAIL_INPUT,
            toolLabel: 'Send email',
            template: 'email',
            alternativeToolNames: ['draft_email'],
          },
        },
      });

      if (call === null) {
        throw new Error('Expected the call to parse');
      }

      return call;
    };

    it('saves it as a draft, an alternative the proposal offers', async () => {
      const executeTool = jest
        .fn()
        .mockResolvedValue({ success: true, message: 'Draft saved' });

      const completion = await parseEmailCall().complete({
        output: {
          decision: 'approve',
          toolName: 'draft_email',
          arguments: { ...EMAIL_INPUT.arguments, subject: 'Renewal terms' },
        },
        context: { executeTool },
      });

      expect(executeTool).toHaveBeenCalledWith({
        toolName: 'draft_email',
        args: { ...EMAIL_INPUT.arguments, subject: 'Renewal terms' },
      });
      expect(completion.toolResult).toMatchObject({
        result: { status: 'approved', proposal: { toolName: 'draft_email' } },
      });
      expect(completion.answerText).toBe(
        'Approve "Follow up on the renewal", running draft_email instead.',
      );
    });

    describe('approved as an edited draft', () => {
      const DRAFT_ARGUMENTS = { ...EMAIL_INPUT.arguments, subject: 'Terms' };
      const DRAFT_APPROVAL = {
        decision: 'approve',
        toolName: 'draft_email',
        arguments: DRAFT_ARGUMENTS,
      };
      const WAITING_RESULT = {
        proposal: { toolName: 'send_email', arguments: EMAIL_INPUT.arguments },
        approvedProposal: {
          toolName: 'draft_email',
          arguments: DRAFT_ARGUMENTS,
        },
      };

      it('shows the draft while it waits, and keeps the proposal its answer is checked against', () => {
        const emailCall = parseEmailCall();

        expect(
          emailCall.queue?.toQueuedCompletion(DRAFT_APPROVAL)?.toolResult,
        ).toMatchObject({ result: { status: 'queued', ...WAITING_RESULT } });
        expect(emailCall.toRunningToolResult?.(DRAFT_APPROVAL)).toMatchObject({
          result: { status: 'running', ...WAITING_RESULT },
        });
      });

      it('reports the draft, not the proposed send, when its run is interrupted', () => {
        const interruptedCall = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(
          EMAIL_INPUT,
          parseEmailCall().toRunningToolResult?.(DRAFT_APPROVAL),
        );

        expect(interruptedCall?.toInterruptedToolResult?.()).toMatchObject({
          result: {
            status: 'failed',
            proposal: { toolName: 'draft_email', arguments: DRAFT_ARGUMENTS },
          },
        });
      });
    });

    it('refuses a tool the proposal does not offer', () => {
      expect(
        parseEmailCall().validate({
          decision: 'approve',
          toolName: 'delete_one_company',
        }),
      ).toMatchObject({ isValid: false });
    });

    it('runs nothing when the approved email has no body', async () => {
      const executeTool = jest.fn();
      const { body: _body, ...argumentsWithoutBody } = EMAIL_INPUT.arguments;

      const completion = await parseEmailCall().complete({
        output: { decision: 'approve', arguments: argumentsWithoutBody },
        context: { executeTool },
      });

      expect(executeTool).not.toHaveBeenCalled();
      expect(completion.toolResult).toMatchObject({
        result: { status: 'failed' },
      });
    });

    it('sends from the proposed account even when the answer names another', async () => {
      const executeTool = jest
        .fn()
        .mockResolvedValue({ success: true, message: 'Email sent' });

      await parseEmailCall().complete({
        output: {
          decision: 'approve',
          arguments: {
            ...EMAIL_INPUT.arguments,
            connectedAccountId: '20202020-5b7c-4d2e-8f1a-3c9e6b2d4f02',
          },
        },
        context: { executeTool },
      });

      expect(executeTool).toHaveBeenCalledWith({
        toolName: 'send_email',
        args: EMAIL_INPUT.arguments,
      });
    });
  });
});
