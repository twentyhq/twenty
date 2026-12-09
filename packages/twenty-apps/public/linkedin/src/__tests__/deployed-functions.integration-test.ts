import { describe, expect, it } from 'vitest';

import { executeDeployedFunctionOrThrow } from './execute-deployed-function-or-throw';

describe('LinkedIn app deployed functions', () => {
  it('returns no personal account options for a run without a member', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-list-account-options',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual([]);
  });

  it.each([
    'linkedin-send-message-action',
    'linkedin-send-connection-request-action',
    'linkedin-follow-person-action',
    'linkedin-follow-company-action',
    'linkedin-visit-profile-action',
    'linkedin-enrich-person-action',
    'linkedin-enrich-company-action',
    'linkedin-unfollow-person-action',
    'linkedin-remove-connection-action',
    'linkedin-withdraw-connection-request-action',
    'linkedin-endorse-skill-action',
    'linkedin-react-to-latest-post-action',
    'linkedin-comment-on-latest-post-action',
    'linkedin-send-inmail-action',
    'linkedin-search-people-action',
    'linkedin-search-companies-action',
    'linkedin-save-sales-navigator-lead-action',
    'linkedin-save-sales-navigator-account-action',
  ])(
    'rejects an unavailable account when executing %s',
    async (functionName) => {
      const execution = await executeDeployedFunctionOrThrow({
        functionName,
        payload: {
          connectedAccountId: '5b43def5-f2dd-44ca-bb70-8925d2617a29',
          recipientProfileUrl: 'https://www.linkedin.com/in/ada-lovelace',
          messageText: 'Hello',
          commentText: 'Hello',
          skillName: 'Python',
          keywords: 'crm',
          listId: 'list-1',
        },
      });

      expect(execution.status).toBe('ERROR');
      expect(execution.error).toMatchObject({
        errorMessage:
          'This LinkedIn account is unavailable to this run. A personal account only works in a workflow launched manually by its owner, not from a record, schedule or webhook trigger.',
      });
    },
  );

  it('binds no channel on install when no LinkedIn account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-post-install',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      boundChannelCount: 0,
      keptOnAllChatsConnectionCount: 0,
    });
  });

  it('uninstalls cleanly when no LinkedIn account is connected', async () => {
    const execution = await executeDeployedFunctionOrThrow({
      functionName: 'linkedin-uninstall',
    });

    expect(execution.status).toBe('SUCCESS');
    expect(execution.data).toEqual({
      removedConnectionCount: 0,
    });
  });
});
