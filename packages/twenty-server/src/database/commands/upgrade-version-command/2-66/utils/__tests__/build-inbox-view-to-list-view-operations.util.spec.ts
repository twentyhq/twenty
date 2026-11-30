import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';

import { buildInboxViewToListViewOperations } from 'src/database/commands/upgrade-version-command/2-66/utils/build-inbox-view-to-list-view-operations.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';

const WORKSPACE_CUSTOM_APPLICATION = '20202020-0000-4000-8000-0000000000c1';
const CHANNEL_OPEN_VIEW = '20202020-0000-4000-8000-0000000000c2';
const NOW = '2026-11-30T00:00:00.000Z';
const INBOX_THREAD = STANDARD_OBJECTS.agentChatThread;
const STANDARD_OPEN_VIEW = INBOX_THREAD.views.open;

const LIST_VIEW_PROPERTIES = {
  type: ViewType.LIST,
  isCompact: false,
  listPinnedFieldMetadataUniversalIdentifier:
    INBOX_THREAD.fields.lastActivityAt.universalIdentifier,
  updatedAt: NOW,
};

const INBOX_THREAD_VIEW_FIELD_NAMES = [
  'title',
  'channelId',
  'lastMessageSenderWorkspaceMemberId',
  'lastMessageText',
  'assignee',
  'createdAt',
] as const;

const buildInboxFlatView = ({
  universalIdentifier,
  applicationUniversalIdentifier,
  type = ViewType.INBOX,
}: {
  universalIdentifier: string;
  applicationUniversalIdentifier: string;
  type?: ViewType;
}) => ({
  universalIdentifier,
  applicationUniversalIdentifier,
  type,
  isCompact: false,
  listPinnedFieldMetadataUniversalIdentifier: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const STANDARD_INBOX_VIEW = buildInboxFlatView({
  universalIdentifier: STANDARD_OPEN_VIEW.universalIdentifier,
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION.universalIdentifier,
});

const CHANNEL_INBOX_VIEW = buildInboxFlatView({
  universalIdentifier: CHANNEL_OPEN_VIEW,
  applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
});

const pickViewFieldPlacement = ({
  universalIdentifier,
  fieldMetadataUniversalIdentifier,
  position,
}: {
  universalIdentifier: string;
  fieldMetadataUniversalIdentifier: string;
  position: number;
}) => ({ universalIdentifier, fieldMetadataUniversalIdentifier, position });

describe('buildInboxViewToListViewOperations', () => {
  it('should turn inbox views into list views with their view fields, written by their owner', () => {
    const [standardOperation, channelOperation] =
      buildInboxViewToListViewOperations({
        flatViews: [STANDARD_INBOX_VIEW, CHANNEL_INBOX_VIEW],
        flatViewFields: [],
        workspaceCustomApplicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION,
        now: NOW,
      });

    expect(standardOperation.writerApplicationUniversalIdentifier).toBe(
      TWENTY_STANDARD_APPLICATION.universalIdentifier,
    );
    expect(standardOperation.viewsToUpdate).toEqual([
      { ...STANDARD_INBOX_VIEW, ...LIST_VIEW_PROPERTIES },
    ]);
    expect(
      standardOperation.viewFieldsToCreate.map(pickViewFieldPlacement),
    ).toEqual(
      INBOX_THREAD_VIEW_FIELD_NAMES.map((fieldName, position) => ({
        universalIdentifier:
          STANDARD_OPEN_VIEW.viewFields[fieldName].universalIdentifier,
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields[fieldName].universalIdentifier,
        position,
      })),
    );

    expect(channelOperation.writerApplicationUniversalIdentifier).toBe(
      WORKSPACE_CUSTOM_APPLICATION,
    );
    expect(channelOperation.viewsToUpdate).toEqual([
      { ...CHANNEL_INBOX_VIEW, ...LIST_VIEW_PROPERTIES },
    ]);
    expect(
      channelOperation.viewFieldsToCreate.map(
        ({ fieldMetadataUniversalIdentifier, position }) => ({
          fieldMetadataUniversalIdentifier,
          position,
        }),
      ),
    ).toEqual(
      INBOX_THREAD_VIEW_FIELD_NAMES.map((fieldName, position) => ({
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields[fieldName].universalIdentifier,
        position,
      })),
    );
  });

  it('should only add the missing view fields, keeping the title first', () => {
    const [{ viewFieldsToCreate }] = buildInboxViewToListViewOperations({
      flatViews: [CHANNEL_INBOX_VIEW],
      flatViewFields: [
        {
          viewUniversalIdentifier: CHANNEL_OPEN_VIEW,
          fieldMetadataUniversalIdentifier:
            INBOX_THREAD.fields.channelId.universalIdentifier,
          position: 0,
        },
        {
          viewUniversalIdentifier: CHANNEL_OPEN_VIEW,
          fieldMetadataUniversalIdentifier:
            INBOX_THREAD.fields.assignee.universalIdentifier,
          position: 3,
        },
      ],
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION,
      now: NOW,
    });

    expect(
      viewFieldsToCreate.map(
        ({ fieldMetadataUniversalIdentifier, position }) => ({
          fieldMetadataUniversalIdentifier,
          position,
        }),
      ),
    ).toEqual([
      {
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields.title.universalIdentifier,
        position: -1,
      },
      {
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields.lastMessageSenderWorkspaceMemberId
            .universalIdentifier,
        position: 6,
      },
      {
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields.lastMessageText.universalIdentifier,
        position: 7,
      },
      {
        fieldMetadataUniversalIdentifier:
          INBOX_THREAD.fields.createdAt.universalIdentifier,
        position: 9,
      },
    ]);
  });

  it('should do nothing once no view has the inbox type', () => {
    expect(
      buildInboxViewToListViewOperations({
        flatViews: [
          { ...STANDARD_INBOX_VIEW, type: ViewType.LIST },
          { ...CHANNEL_INBOX_VIEW, type: ViewType.LIST },
        ],
        flatViewFields: [],
        workspaceCustomApplicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION,
        now: NOW,
      }),
    ).toEqual([]);
  });
});
