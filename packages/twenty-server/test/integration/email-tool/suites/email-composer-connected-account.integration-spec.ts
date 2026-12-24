import { EmailOperation } from 'twenty-shared/types';
import { EmailComposerService } from 'src/engine/core-modules/tool/tools/email-tool/email-composer.service';

import { buildEmailDocument } from 'test/integration/utils/build-email-document.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';

const PHIL_USER_WORKSPACE_ID = '20202020-7169-42cf-bc47-1cfef15264b1';
const PHIL_CONNECTED_ACCOUNT_ID = '20202020-cafc-4323-908d-e5b42ad69fdf';

const JONY_USER_WORKSPACE_ID = '20202020-3957-4908-9c36-2929a23f8353';
const JONY_CONNECTED_ACCOUNT_ID = '20202020-0cc8-4d60-a3a4-803245698908';

const OTHER_WORKSPACE_ID = '20202020-0000-4000-8000-0000000000aa';

const UNKNOWN_USER_WORKSPACE_ID = '20202020-0000-4000-8000-00000000dead';
const UNKNOWN_CONNECTED_ACCOUNT_ID = '20202020-0000-4000-8000-00000000beef';

const baseParams = {
  recipients: { to: 'customer@example.com' },
  subject: 'Subject',
  body: buildEmailDocument('body'),
  files: [],
};

const getFirstWorkspaceConnectedAccountId = async (): Promise<string> => {
  const [{ id }] = await global.testDataSource.query(
    `SELECT id FROM core."connectedAccount"
     WHERE "workspaceId" = $1 AND "archivedAt" IS NULL
       AND provider NOT IN ('app', 'oidc', 'saml')
     ORDER BY "createdAt" ASC, id ASC
     LIMIT 1`,
    [WORKSPACE_ID],
  );

  return id;
};

const readConnectedAccountState = async (
  connectedAccountId: string,
): Promise<{ scope: string; archivedAt: string | null }> => {
  const [state] = await global.testDataSource.query(
    `SELECT scope, "archivedAt" FROM core."connectedAccount" WHERE id = $1`,
    [connectedAccountId],
  );

  return state;
};

const setScope = async (connectedAccountId: string, scope: string) => {
  await global.testDataSource.query(
    `UPDATE core."connectedAccount" SET scope = $1 WHERE id = $2`,
    [scope, connectedAccountId],
  );
};

const getFirstWorkspaceSharedMailboxId = async (): Promise<string> => {
  const [{ id }] = await global.testDataSource.query(
    `SELECT id FROM core."connectedAccount"
     WHERE "workspaceId" = $1 AND "archivedAt" IS NULL AND scope = 'WORKSPACE'
       AND provider NOT IN ('app', 'oidc', 'saml')
     ORDER BY "createdAt" ASC, id ASC
     LIMIT 1`,
    [WORKSPACE_ID],
  );

  return id;
};

const getWorkspaceSharedConnectedAccountIds = async (): Promise<string[]> => {
  const rows = await global.testDataSource.query(
    `SELECT id FROM core."connectedAccount"
     WHERE "workspaceId" = $1 AND scope = 'WORKSPACE'`,
    [WORKSPACE_ID],
  );

  return rows.map((row: { id: string }) => row.id);
};

const insertConnectedAccount = async ({
  id,
  provider,
  userWorkspaceId,
  scope = 'USER',
}: {
  id: string;
  provider: 'app' | 'oidc' | 'saml' | 'email_group';
  userWorkspaceId: string;
  scope?: 'USER' | 'WORKSPACE';
}) => {
  await global.testDataSource.query(
    `INSERT INTO core."connectedAccount"
       (id, handle, provider, "userWorkspaceId", "workspaceId", scope, "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, $6, '1970-01-01T00:00:00Z', now())`,
    [
      id,
      `${provider}@example.com`,
      provider,
      userWorkspaceId,
      WORKSPACE_ID,
      scope,
    ],
  );
};

const insertNonMailboxConnectedAccount = async (params: {
  id: string;
  provider: 'app' | 'oidc' | 'saml';
  userWorkspaceId: string;
}) => insertConnectedAccount(params);

const deleteConnectedAccount = async (connectedAccountId: string) => {
  await global.testDataSource.query(
    `DELETE FROM core."connectedAccount" WHERE id = $1`,
    [connectedAccountId],
  );
};

const setArchivedAt = async (
  connectedAccountId: string,
  archivedAt: string | null,
) => {
  await global.testDataSource.query(
    `UPDATE core."connectedAccount" SET "archivedAt" = $1 WHERE id = $2`,
    [archivedAt, connectedAccountId],
  );
};

type ComposeEmailArgs = Parameters<EmailComposerService['composeEmail']>[0];

describe('EmailComposerService connected account resolution (integration)', () => {
  let service: EmailComposerService;

  beforeAll(() => {
    service = getAppProviderByClassName<EmailComposerService>(
      'EmailComposerService',
    );
  });

  describe('when the caller names a connected account', () => {
    it.each([EmailOperation.SEND, EmailOperation.DRAFT])(
      'uses the caller own account to %s',
      async (operation) => {
        const result = await service.composeEmail({
          parameters: {
            ...baseParams,
            connectedAccountId: PHIL_CONNECTED_ACCOUNT_ID,
          },
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: PHIL_USER_WORKSPACE_ID,
          },
          operation,
        });

        expect(result.success).toBe(true);
        expect(result.success && result.data.connectedAccount.id).toBe(
          PHIL_CONNECTED_ACCOUNT_ID,
        );
      },
    );

    it.each([EmailOperation.SEND, EmailOperation.DRAFT])(
      'refuses to %s from the private account of a colleague',
      async (operation) => {
        await expect(
          service.composeEmail({
            parameters: {
              ...baseParams,
              connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
            },
            context: {
              workspaceId: WORKSPACE_ID,
              userWorkspaceId: PHIL_USER_WORKSPACE_ID,
            },
            operation,
          }),
        ).rejects.toThrow('is not usable by user workspace');
      },
    );

    it('refuses a private account when the caller has no user workspace', async () => {
      await expect(
        service.composeEmail({
          parameters: {
            ...baseParams,
            connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
          },
          context: { workspaceId: WORKSPACE_ID },
          operation: EmailOperation.SEND,
        }),
      ).rejects.toThrow('is not usable by a caller without a user workspace');
    });

    it('uses a colleague account once it is shared with the whole workspace', async () => {
      const { scope } = await readConnectedAccountState(
        JONY_CONNECTED_ACCOUNT_ID,
      );

      await setScope(JONY_CONNECTED_ACCOUNT_ID, 'WORKSPACE');

      try {
        const result = await service.composeEmail({
          parameters: {
            ...baseParams,
            connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
          },
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: PHIL_USER_WORKSPACE_ID,
          },
          operation: EmailOperation.SEND,
        });

        expect(result.success).toBe(true);
        expect(result.success && result.data.connectedAccount.id).toBe(
          JONY_CONNECTED_ACCOUNT_ID,
        );
      } finally {
        await setScope(JONY_CONNECTED_ACCOUNT_ID, scope);
      }
    });

    it.each([
      ['a caller', (params: ComposeEmailArgs) => service.composeEmail(params)],
      [
        'a workflow step',
        (params: ComposeEmailArgs) =>
          service.composeEmailForWorkflowStep(params),
      ],
    ])(
      'refuses an account of another workspace named by %s',
      async (_caller, composeEmail) => {
        await expect(
          composeEmail({
            parameters: {
              ...baseParams,
              connectedAccountId: PHIL_CONNECTED_ACCOUNT_ID,
            },
            context: {
              workspaceId: OTHER_WORKSPACE_ID,
              userWorkspaceId: PHIL_USER_WORKSPACE_ID,
            },
            operation: EmailOperation.SEND,
          }),
        ).rejects.toThrow('No connected account found for id');
      },
    );

    it('sends a workflow step from the account picked in it, whoever runs the workflow', async () => {
      const result = await service.composeEmailForWorkflowStep({
        parameters: {
          ...baseParams,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        context: {
          workspaceId: WORKSPACE_ID,
          userWorkspaceId: PHIL_USER_WORKSPACE_ID,
        },
        operation: EmailOperation.SEND,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        JONY_CONNECTED_ACCOUNT_ID,
      );
    });

    it('sends a workflow step from the account picked in it when no member runs the workflow', async () => {
      const result = await service.composeEmailForWorkflowStep({
        parameters: {
          ...baseParams,
          connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
        },
        context: { workspaceId: WORKSPACE_ID },
        operation: EmailOperation.SEND,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        JONY_CONNECTED_ACCOUNT_ID,
      );
    });

    it('throws when the id is not a valid UUID', async () => {
      await expect(
        service.composeEmail({
          parameters: { ...baseParams, connectedAccountId: 'not-a-uuid' },
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: PHIL_USER_WORKSPACE_ID,
          },
          operation: EmailOperation.SEND,
        }),
      ).rejects.toThrow('Connected account id is not a valid UUID');
    });

    it('throws when no connected account matches the id', async () => {
      await expect(
        service.composeEmail({
          parameters: {
            ...baseParams,
            connectedAccountId: UNKNOWN_CONNECTED_ACCOUNT_ID,
          },
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: PHIL_USER_WORKSPACE_ID,
          },
          operation: EmailOperation.SEND,
        }),
      ).rejects.toThrow(
        `No connected account found for id '${UNKNOWN_CONNECTED_ACCOUNT_ID}'`,
      );
    });

    it('refuses an application connection that cannot carry mail', async () => {
      const appConnectedAccountId = '20202020-0000-4000-8000-0000000000a1';

      await insertNonMailboxConnectedAccount({
        id: appConnectedAccountId,
        provider: 'app',
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      try {
        await expect(
          service.composeEmail({
            parameters: {
              ...baseParams,
              connectedAccountId: appConnectedAccountId,
            },
            context: {
              workspaceId: WORKSPACE_ID,
              userWorkspaceId: PHIL_USER_WORKSPACE_ID,
            },
            operation: EmailOperation.SEND,
          }),
        ).rejects.toThrow('cannot send email');
      } finally {
        await deleteConnectedAccount(appConnectedAccountId);
      }
    });

    it('refuses an archived account named explicitly', async () => {
      const { archivedAt } = await readConnectedAccountState(
        JONY_CONNECTED_ACCOUNT_ID,
      );

      await setArchivedAt(JONY_CONNECTED_ACCOUNT_ID, new Date().toISOString());

      try {
        await expect(
          service.composeEmail({
            parameters: {
              ...baseParams,
              connectedAccountId: JONY_CONNECTED_ACCOUNT_ID,
            },
            context: {
              workspaceId: WORKSPACE_ID,
              userWorkspaceId: JONY_USER_WORKSPACE_ID,
            },
            operation: EmailOperation.SEND,
          }),
        ).rejects.toThrow('No connected account found for id');
      } finally {
        await setArchivedAt(JONY_CONNECTED_ACCOUNT_ID, archivedAt);
      }
    });
  });

  describe('when drafting rather than sending', () => {
    it('composes a draft from the caller own mailbox', async () => {
      const result = await service.composeEmail({
        parameters: baseParams,
        context: {
          workspaceId: WORKSPACE_ID,
          userWorkspaceId: PHIL_USER_WORKSPACE_ID,
        },
        operation: EmailOperation.DRAFT,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        PHIL_CONNECTED_ACCOUNT_ID,
      );
    });

    it('refuses an email group, which has no drafts folder', async () => {
      const emailGroupConnectedAccountId =
        '20202020-0000-4000-8000-0000000000a4';

      await insertConnectedAccount({
        id: emailGroupConnectedAccountId,
        provider: 'email_group',
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
        scope: 'WORKSPACE',
      });

      try {
        await expect(
          service.composeEmail({
            parameters: {
              ...baseParams,
              connectedAccountId: emailGroupConnectedAccountId,
            },
            context: { workspaceId: WORKSPACE_ID },
            operation: EmailOperation.DRAFT,
          }),
        ).rejects.toThrow('cannot draft email');
      } finally {
        await deleteConnectedAccount(emailGroupConnectedAccountId);
      }
    });
  });

  describe('when the caller names none', () => {
    it('composes from the caller own account rather than the first of the workspace', async () => {
      const result = await service.composeEmail({
        parameters: baseParams,
        context: {
          workspaceId: WORKSPACE_ID,
          userWorkspaceId: PHIL_USER_WORKSPACE_ID,
        },
        operation: EmailOperation.SEND,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        PHIL_CONNECTED_ACCOUNT_ID,
      );
    });

    it('skips an older application connection and still picks the mailbox', async () => {
      const appConnectedAccountId = '20202020-0000-4000-8000-0000000000a2';

      await insertNonMailboxConnectedAccount({
        id: appConnectedAccountId,
        provider: 'app',
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      try {
        const result = await service.composeEmail({
          parameters: baseParams,
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: PHIL_USER_WORKSPACE_ID,
          },
          operation: EmailOperation.SEND,
        });

        expect(result.success).toBe(true);
        expect(result.success && result.data.connectedAccount.id).toBe(
          PHIL_CONNECTED_ACCOUNT_ID,
        );
      } finally {
        await deleteConnectedAccount(appConnectedAccountId);
      }
    });

    it('skips an older SSO connection when no member runs the workflow', async () => {
      const oidcConnectedAccountId = '20202020-0000-4000-8000-0000000000a3';

      await insertNonMailboxConnectedAccount({
        id: oidcConnectedAccountId,
        provider: 'oidc',
        userWorkspaceId: PHIL_USER_WORKSPACE_ID,
      });

      try {
        const firstWorkspaceConnectedAccountId =
          await getFirstWorkspaceConnectedAccountId();

        const result = await service.composeEmailForWorkflowStep({
          parameters: baseParams,
          context: { workspaceId: WORKSPACE_ID },
          operation: EmailOperation.SEND,
        });

        expect(result.success).toBe(true);
        expect(result.success && result.data.connectedAccount.id).toBe(
          firstWorkspaceConnectedAccountId,
        );
        expect(result.success && result.data.connectedAccount.id).not.toBe(
          oidcConnectedAccountId,
        );
      } finally {
        await deleteConnectedAccount(oidcConnectedAccountId);
      }
    });

    it('falls back to an account shared with the whole workspace', async () => {
      const { scope } = await readConnectedAccountState(
        JONY_CONNECTED_ACCOUNT_ID,
      );

      await setScope(JONY_CONNECTED_ACCOUNT_ID, 'WORKSPACE');

      try {
        const result = await service.composeEmail({
          parameters: baseParams,
          context: {
            workspaceId: WORKSPACE_ID,
            userWorkspaceId: UNKNOWN_USER_WORKSPACE_ID,
          },
          operation: EmailOperation.SEND,
        });

        expect(result.success).toBe(true);
        expect(result.success && result.data.connectedAccount.id).toBe(
          JONY_CONNECTED_ACCOUNT_ID,
        );
      } finally {
        await setScope(JONY_CONNECTED_ACCOUNT_ID, scope);
      }
    });

    it('throws rather than composing from a colleague account', async () => {
      const sharedConnectedAccountIds =
        await getWorkspaceSharedConnectedAccountIds();

      for (const connectedAccountId of sharedConnectedAccountIds) {
        await setScope(connectedAccountId, 'USER');
      }

      try {
        await expect(
          service.composeEmail({
            parameters: baseParams,
            context: {
              workspaceId: WORKSPACE_ID,
              userWorkspaceId: UNKNOWN_USER_WORKSPACE_ID,
            },
            operation: EmailOperation.SEND,
          }),
        ).rejects.toThrow('available for user workspace');
      } finally {
        for (const connectedAccountId of sharedConnectedAccountIds) {
          await setScope(connectedAccountId, 'WORKSPACE');
        }
      }
    });

    it('takes the first workspace account for a workflow step no member runs', async () => {
      const firstWorkspaceConnectedAccountId =
        await getFirstWorkspaceConnectedAccountId();

      const result = await service.composeEmailForWorkflowStep({
        parameters: baseParams,
        context: { workspaceId: WORKSPACE_ID },
        operation: EmailOperation.SEND,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        firstWorkspaceConnectedAccountId,
      );
    });

    it('only takes a workspace-shared account for a caller without a user workspace', async () => {
      const result = await service.composeEmail({
        parameters: baseParams,
        context: { workspaceId: WORKSPACE_ID },
        operation: EmailOperation.SEND,
      });

      expect(result.success).toBe(true);
      expect(result.success && result.data.connectedAccount.id).toBe(
        await getFirstWorkspaceSharedMailboxId(),
      );
    });

    it('throws rather than composing from a private account for a caller without a user workspace', async () => {
      const sharedConnectedAccountIds =
        await getWorkspaceSharedConnectedAccountIds();

      for (const connectedAccountId of sharedConnectedAccountIds) {
        await setScope(connectedAccountId, 'USER');
      }

      try {
        await expect(
          service.composeEmail({
            parameters: baseParams,
            context: { workspaceId: WORKSPACE_ID },
            operation: EmailOperation.SEND,
          }),
        ).rejects.toThrow('a caller without a user workspace');
      } finally {
        for (const connectedAccountId of sharedConnectedAccountIds) {
          await setScope(connectedAccountId, 'WORKSPACE');
        }
      }
    });
  });
});
