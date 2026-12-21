import { PageLayoutType } from 'twenty-shared/types';

import { getAccessibleFrontComponentDraftOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-accessible-front-component-draft-or-throw.util';

const userWorkspaceId = 'member';
const draft = {
  id: 'draft',
  applicationId: 'workspace-app',
  userWorkspaceId,
  expiresAt: Date.now() + 60000,
  pageLayoutType: PageLayoutType.DASHBOARD as const,
  name: 'Companies',
  source: '',
  entrySource: '',
  compiledSource: '',
  checksum: 'checksum',
  componentName: 'Component',
  hasSdkClientImport: false,
  query: { objectName: 'company', select: ['name'], limit: 1 },
  objectNamePlural: 'companies',
  sampleRecords: [{ name: 'Acme' }],
};
const chatDraft = { ...draft, threadId: 'original-chat' };
const otherChat = { threadId: 'other-chat' };

describe('getAccessibleFrontComponentDraftOrThrow', () => {
  it('lets only the author open an MCP draft in the preview page', () => {
    const mcpDraft = { ...draft, mcpApplicationId: 'client' };
    const preview = (memberId: string) =>
      getAccessibleFrontComponentDraftOrThrow({
        draft: mcpDraft,
        userWorkspaceId: memberId,
        access: { action: 'preview' },
      });

    expect(preview(userWorkspaceId)).toBe(mcpDraft);
    expect(() => preview('another-member')).toThrow(
      'Component draft not found or expired.',
    );
  });

  it('lets the author read a draft from another chat', () => {
    expect(
      getAccessibleFrontComponentDraftOrThrow({
        draft: chatDraft,
        userWorkspaceId,
        access: { action: 'read', origin: otherChat },
      }),
    ).toBe(chatDraft);
  });

  it('tells the author to start a new draft when revising from another chat', () => {
    expect(() =>
      getAccessibleFrontComponentDraftOrThrow({
        draft: chatDraft,
        userWorkspaceId,
        access: { action: 'revise', origin: otherChat },
      }),
    ).toThrow('belongs to another chat. Start a new draft.');
  });

  it('keeps publication in the original chat', () => {
    expect(() =>
      getAccessibleFrontComponentDraftOrThrow({
        draft: chatDraft,
        userWorkspaceId,
        access: { action: 'publish', origin: otherChat },
      }),
    ).toThrow('Approve this draft in its original chat.');
  });

  it.each(['read', 'revise', 'publish'] as const)(
    'scopes MCP %s to the calling application',
    (action) => {
      const mcpDraft = { ...draft, mcpApplicationId: 'client' };
      const accessDraft = (mcpApplicationId: string | null) =>
        getAccessibleFrontComponentDraftOrThrow({
          draft: mcpDraft,
          userWorkspaceId,
          access: { action, origin: { mcpApplicationId } },
        });

      expect(accessDraft('client')).toBe(mcpDraft);
      expect(() => accessDraft('other-client')).toThrow(
        'Component draft not found or expired.',
      );
      expect(() => accessDraft(null)).toThrow(
        'Component draft not found or expired.',
      );
    },
  );
});
