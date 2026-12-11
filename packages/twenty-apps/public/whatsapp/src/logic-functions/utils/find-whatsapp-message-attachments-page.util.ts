import { CoreApiClient } from 'twenty-client-sdk/core';
import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';

import { WHATSAPP_BACKFILL_PERSON_FILES_PAGE_SIZE } from 'src/constants/whatsapp-backfill-person-files-page-size.constant';

export type WhatsappMessageAttachmentRecord = {
  id: string;
  cursor: string;
  label: string;
  url: string | undefined;
  messageChannelIds: string[];
  participants: IngestMessageParticipant[];
};

type Edges<TNode> = { edges?: { node: TNode }[] } | null;

type AttachmentNode = {
  id: string;
  file?: { label: string; url?: string | null }[] | null;
  targetMessage?: {
    messageParticipants?: Edges<{
      role: IngestMessageParticipant['role'];
      handle: string | null;
      personId: string | null;
    }>;
    messageChannelMessageAssociations?: Edges<{ messageChannelId: string }>;
  } | null;
};

const toNodes = <TNode>(connection: Edges<TNode> | undefined): TNode[] =>
  (connection?.edges ?? []).map(({ node }) => node);

export const findWhatsappMessageAttachmentsPage = async ({
  importedBefore,
  cursor,
}: {
  importedBefore: string;
  cursor?: string;
}): Promise<{
  items: WhatsappMessageAttachmentRecord[];
  hasNextPage: boolean;
}> => {
  const { attachments } = await new CoreApiClient({
    runAs: 'application',
  }).query({
    attachments: {
      __args: {
        filter: {
          targetMessageId: { is: 'NOT_NULL' },
          createdAt: { lt: importedBefore },
        },
        orderBy: [{ createdAt: 'AscNullsFirst' }],
        first: WHATSAPP_BACKFILL_PERSON_FILES_PAGE_SIZE,
        ...(cursor === undefined ? {} : { after: cursor }),
      },
      pageInfo: { hasNextPage: true },
      edges: {
        cursor: true,
        node: {
          id: true,
          file: { label: true, url: true },
          targetMessage: {
            messageParticipants: {
              edges: { node: { role: true, handle: true, personId: true } },
            },
            messageChannelMessageAssociations: {
              edges: { node: { messageChannelId: true } },
            },
          },
        },
      },
    },
  });

  return {
    items: (attachments?.edges ?? []).map(
      ({ cursor, node }: { cursor: string; node: AttachmentNode }) => {
        const [file] = node.file ?? [];

        return {
          id: node.id,
          cursor,
          label: file?.label ?? '',
          url: file?.url ?? undefined,
          messageChannelIds: toNodes(
            node.targetMessage?.messageChannelMessageAssociations,
          ).map(({ messageChannelId }) => messageChannelId),
          participants: toNodes(node.targetMessage?.messageParticipants).map(
            ({ role, handle, personId }) => ({
              role,
              handle: handle ?? '',
              ...(personId === null ? {} : { personId }),
            }),
          ),
        };
      },
    ),
    hasNextPage: attachments?.pageInfo?.hasNextPage ?? false,
  };
};
