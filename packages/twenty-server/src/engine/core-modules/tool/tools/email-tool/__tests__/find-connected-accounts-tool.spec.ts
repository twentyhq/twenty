import { Test } from '@nestjs/testing';

import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';

import { FindConnectedAccountsTool } from 'src/engine/core-modules/tool/tools/email-tool/find-connected-accounts-tool';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { type ConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/types/connected-account-usable-by-caller.type';

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';

const buildMailbox = (
  overrides: Partial<ConnectedAccountUsableByCaller>,
): ConnectedAccountUsableByCaller => ({
  id: 'account-1',
  handle: 'jane@example.com',
  handleAliases: null,
  provider: ConnectedAccountProvider.GOOGLE,
  name: null,
  scope: 'USER',
  userWorkspaceId: 'user-workspace-1',
  connectionParameters: null,
  scopes: [GMAIL_COMPOSE_SCOPE],
  ...overrides,
});

const toolExecutionContext: ToolExecutionContext = {
  workspaceId: 'workspace-1',
  userWorkspaceId: 'user-workspace-1',
};

describe('FindConnectedAccountsTool', () => {
  let findMailboxesUsableByCaller: jest.Mock;
  let tool: FindConnectedAccountsTool;

  beforeEach(async () => {
    findMailboxesUsableByCaller = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        FindConnectedAccountsTool,
        {
          provide: ConnectedAccountMetadataService,
          useValue: { findMailboxesUsableByCaller },
        },
      ],
    }).compile();

    tool = module.get(FindConnectedAccountsTool);
  });

  it('should list the mailboxes the caller can send from', async () => {
    findMailboxesUsableByCaller.mockResolvedValue([buildMailbox({})]);

    await tool.execute({}, toolExecutionContext);

    expect(findMailboxesUsableByCaller).toHaveBeenCalledTimes(1);
    expect(findMailboxesUsableByCaller).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      userWorkspaceId: 'user-workspace-1',
      operation: EmailOperation.SEND,
    });
  });

  it('should mark a mailbox holding the draft permission as able to draft', async () => {
    findMailboxesUsableByCaller.mockResolvedValue([buildMailbox({})]);

    const output = await tool.execute({}, toolExecutionContext);

    expect(output.result).toEqual({
      count: '1',
      records: [
        {
          id: 'account-1',
          handle: 'jane@example.com',
          handleAliases: null,
          provider: ConnectedAccountProvider.GOOGLE,
          name: null,
          scope: 'USER',
          canDraftEmail: true,
        },
      ],
    });
  });

  it('should say why a mailbox without the draft permission cannot draft', async () => {
    findMailboxesUsableByCaller.mockResolvedValue([
      buildMailbox({ scopes: ['https://www.googleapis.com/auth/gmail.send'] }),
    ]);

    const output = await tool.execute({}, toolExecutionContext);

    expect(output.result).toMatchObject({
      records: [
        {
          id: 'account-1',
          canDraftEmail: false,
          draftEmailUnavailableReason: expect.stringContaining(
            'without permission to create drafts',
          ),
        },
      ],
    });
  });

  it('should say that an email group cannot draft', async () => {
    findMailboxesUsableByCaller.mockResolvedValue([
      buildMailbox({
        provider: ConnectedAccountProvider.EMAIL_GROUP,
        scope: 'WORKSPACE',
        scopes: null,
      }),
    ]);

    const output = await tool.execute({}, toolExecutionContext);

    expect(output.result).toMatchObject({
      records: [
        {
          canDraftEmail: false,
          draftEmailUnavailableReason:
            'This kind of mailbox can send email but cannot save drafts.',
        },
      ],
    });
  });

  it('should return neither scopes nor connection parameters', async () => {
    findMailboxesUsableByCaller.mockResolvedValue([buildMailbox({})]);

    const output = await tool.execute({}, toolExecutionContext);
    const serializedOutput = JSON.stringify(output);

    expect(serializedOutput).not.toContain('connectionParameters');
    expect(serializedOutput).not.toContain('scopes');
    expect(serializedOutput).not.toContain(GMAIL_COMPOSE_SCOPE);
  });
});
