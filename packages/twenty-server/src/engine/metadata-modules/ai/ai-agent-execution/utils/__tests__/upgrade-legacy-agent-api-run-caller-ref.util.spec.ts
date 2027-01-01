import { upgradeLegacyAgentApiRunCallerRef } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/upgrade-legacy-agent-api-run-caller-ref.util';

describe('upgradeLegacyAgentApiRunCallerRef', () => {
  it.each([
    {
      name: 'the member the run was asked to act as',
      ref: { runAsWorkspaceMemberId: 'run-as-member-id' },
      authority: {
        type: 'workspaceMember',
        workspaceMemberId: 'run-as-member-id',
      },
    },
    {
      name: 'the calling member',
      ref: {
        runAsWorkspaceMemberId: null,
        callerWorkspaceMemberId: 'caller-member-id',
      },
      authority: {
        type: 'workspaceMember',
        workspaceMemberId: 'caller-member-id',
      },
    },
    {
      name: 'the calling API key',
      ref: { runAsWorkspaceMemberId: null, callerApiKeyId: 'api-key-id' },
      authority: { type: 'apiKey', apiKeyId: 'api-key-id' },
    },
    {
      name: 'the application when no caller was stored',
      ref: { runAsWorkspaceMemberId: null },
      authority: { type: 'application' },
    },
  ])('keeps acting as $name', ({ ref, authority }) => {
    expect(
      upgradeLegacyAgentApiRunCallerRef({ agentId: 'agent-id', ...ref }),
    ).toMatchObject({
      agentId: 'agent-id',
      identity: { authority, limits: [] },
    });
  });

  it('leaves a ref that already carries an identity untouched', () => {
    const ref = {
      agentId: 'agent-id',
      identity: { authority: { type: 'application' }, limits: [] },
    };

    expect(upgradeLegacyAgentApiRunCallerRef(ref)).toBe(ref);
  });
});
