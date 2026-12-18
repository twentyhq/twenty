import { MessageFolderImportPolicy } from 'twenty-shared/types';
import { filterGmailMessagesByFolderPolicy } from 'src/modules/messaging/message-import-manager/drivers/gmail/utils/filter-gmail-messages-by-folder-policy.util';

const CONNECTED_ACCOUNT = {
  handle: 'jane@acme.com',
  handleAliases: ['jane@acme.io'],
};

const createMessage = ({
  externalId,
  labelIds,
  listId,
}: {
  externalId: string;
  labelIds: string[];
  listId?: string;
}) => ({
  externalId,
  labelIds,
  messageHeaders: listId ? [{ name: 'List-Id', value: listId }] : [],
});

const createFolder = ({
  externalId,
  isSynced,
}: {
  externalId: string;
  isSynced: boolean;
}) => ({
  externalId,
  isSynced,
});

describe('filterGmailMessagesByFolderPolicy', () => {
  describe('ALL_FOLDERS policy', () => {
    it('bypasses all filtering', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['SPAM', 'CATEGORY_PROMOTIONS'],
        }),
        createMessage({ externalId: '2', labelIds: ['TRASH'] }),
        createMessage({
          externalId: '3',
          labelIds: ['INBOX', 'CATEGORY_SOCIAL'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
        },
      });

      expect(result).toHaveLength(3);
    });
  });

  describe('only custom labels synced', () => {
    const CRM_LABEL = 'Label_CRM';
    const DEALS_LABEL = 'Label_Deals';

    it('includes message with synced label even if it also has non-synced labels', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: [
            CRM_LABEL,
            DEALS_LABEL,
            'IMPORTANT',
            'CATEGORY_PERSONAL',
            'INBOX',
          ],
        }),
        createMessage({
          externalId: '2',
          labelIds: ['IMPORTANT', 'CATEGORY_PERSONAL', 'INBOX'],
        }),
        createMessage({ externalId: '3', labelIds: ['SENT'] }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: false }),
            createFolder({ externalId: 'SENT', isSynced: false }),
            createFolder({ externalId: 'IMPORTANT', isSynced: false }),
            createFolder({ externalId: CRM_LABEL, isSynced: true }),
            createFolder({ externalId: DEALS_LABEL, isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['1']);
    });

    it('ignores all category labels for custom folders', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: [CRM_LABEL, 'CATEGORY_PROMOTIONS'],
        }),
        createMessage({
          externalId: '2',
          labelIds: [CRM_LABEL, 'CATEGORY_SOCIAL'],
        }),
        createMessage({
          externalId: '3',
          labelIds: [CRM_LABEL, 'CATEGORY_FORUMS'],
        }),
        createMessage({
          externalId: '4',
          labelIds: [CRM_LABEL, 'CATEGORY_UPDATES'],
        }),
        createMessage({
          externalId: '5',
          labelIds: [CRM_LABEL, 'CATEGORY_PERSONAL'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: CRM_LABEL, isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result).toHaveLength(5);
    });
  });

  describe('only system folders synced (INBOX/SENT/IMPORTANT)', () => {
    it('excludes promotional/social/forums/updates from INBOX', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['INBOX'] }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_PROMOTIONS'],
        }),
        createMessage({
          externalId: '3',
          labelIds: ['INBOX', 'CATEGORY_SOCIAL'],
        }),
        createMessage({
          externalId: '4',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
        }),
        createMessage({
          externalId: '5',
          labelIds: ['INBOX', 'CATEGORY_UPDATES'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['1']);
    });

    it('does NOT exclude CATEGORY_PERSONAL (intentionally allowed)', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['INBOX', 'CATEGORY_PERSONAL'],
        }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_PROMOTIONS'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['1']);
    });

    it('applies category exclusions to SENT folder', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['SENT'] }),
        createMessage({
          externalId: '2',
          labelIds: ['SENT', 'CATEGORY_PROMOTIONS'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'SENT', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['1']);
    });

    it('applies category exclusions to IMPORTANT folder', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['IMPORTANT'] }),
        createMessage({
          externalId: '2',
          labelIds: ['IMPORTANT', 'CATEGORY_SOCIAL'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'IMPORTANT', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['1']);
    });
  });

  describe('Google Groups on the account domain', () => {
    const syncInboxOnly = {
      messageFolders: [createFolder({ externalId: 'INBOX', isSynced: true })],
      messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
    };

    it('imports forums mail from a group on the account or alias domain', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: 'Security <security.acme.com>',
        }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: '<sales.acme.io>',
        }),
        createMessage({
          externalId: '3',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: 'support.eu.acme.com',
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: syncInboxOnly,
      });

      expect(result.map((m) => m.externalId)).toEqual(['1', '2', '3']);
    });

    it('still excludes forums mail from outside mailing lists', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
        }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: '<dev.lists.apache.org>',
        }),
        createMessage({
          externalId: '3',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: '<notacme.com>',
        }),
        createMessage({
          externalId: '4',
          labelIds: ['INBOX', 'CATEGORY_FORUMS'],
          listId: '<acme.com.evil.org>',
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: syncInboxOnly,
      });

      expect(result).toHaveLength(0);
    });

    it('keeps other excluded categories excluded for own-domain groups', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['INBOX', 'CATEGORY_UPDATES'],
          listId: '<security.acme.com>',
        }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_FORUMS', 'CATEGORY_PROMOTIONS'],
          listId: '<security.acme.com>',
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: syncInboxOnly,
      });

      expect(result).toHaveLength(0);
    });
  });

  describe('STARRED folder synced (not a category-exclusion folder)', () => {
    it('does NOT apply category exclusions to STARRED', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['STARRED'] }),
        createMessage({
          externalId: '2',
          labelIds: ['STARRED', 'CATEGORY_PROMOTIONS'],
        }),
        createMessage({
          externalId: '3',
          labelIds: ['STARRED', 'CATEGORY_SOCIAL'],
        }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'STARRED', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result).toHaveLength(3);
    });
  });

  describe('mixed: custom label + system folder synced', () => {
    const SALES_LABEL = 'Label_Sales';

    it('includes promo email if in custom label, excludes if only in INBOX', () => {
      const messages = [
        createMessage({
          externalId: '1',
          labelIds: ['INBOX', 'CATEGORY_PROMOTIONS'],
        }),
        createMessage({
          externalId: '2',
          labelIds: ['INBOX', 'CATEGORY_PROMOTIONS', SALES_LABEL],
        }),
        createMessage({ externalId: '3', labelIds: ['INBOX'] }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
            createFolder({ externalId: SALES_LABEL, isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['2', '3']);
    });

    it('requires message to be in at least one synced folder', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['TRASH'] }),
        createMessage({ externalId: '2', labelIds: [SALES_LABEL] }),
        createMessage({ externalId: '3', labelIds: ['INBOX', 'SPAM'] }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
            createFolder({ externalId: SALES_LABEL, isSynced: true }),
            createFolder({ externalId: 'TRASH', isSynced: false }),
            createFolder({ externalId: 'SPAM', isSynced: false }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result.map((m) => m.externalId)).toEqual(['2', '3']);
    });
  });

  describe('edge cases', () => {
    it('excludes messages not in any synced folder', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['TRASH'] }),
        createMessage({ externalId: '2', labelIds: ['SPAM'] }),
        createMessage({ externalId: '3', labelIds: ['DRAFT'] }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result).toHaveLength(0);
    });

    it('handles messages with empty labelIds', () => {
      const messages = [createMessage({ externalId: '1', labelIds: [] })];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [
            createFolder({ externalId: 'INBOX', isSynced: true }),
          ],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result).toHaveLength(0);
    });

    it('handles empty messageFolders array', () => {
      const messages = [
        createMessage({ externalId: '1', labelIds: ['INBOX'] }),
      ];

      const result = filterGmailMessagesByFolderPolicy({
        messages,
        connectedAccount: CONNECTED_ACCOUNT,
        messageChannel: {
          messageFolders: [],
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
      });

      expect(result).toHaveLength(0);
    });
  });
});
