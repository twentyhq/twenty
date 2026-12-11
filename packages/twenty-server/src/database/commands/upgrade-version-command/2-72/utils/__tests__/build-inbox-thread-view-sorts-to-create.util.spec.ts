import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewSortDirection, ViewType } from 'twenty-shared/types';

import { buildInboxThreadViewSortsToCreate } from 'src/database/commands/upgrade-version-command/2-72/utils/build-inbox-thread-view-sorts-to-create.util';

const TWENTY_STANDARD_APPLICATION = '20202020-0000-4000-8000-0000000000a1';
const WORKSPACE_CUSTOM_APPLICATION = '20202020-0000-4000-8000-0000000000c1';
const INBOX_THREAD_OBJECT = STANDARD_OBJECTS.agentChatThread.universalIdentifier;
const OPEN_VIEW = STANDARD_OBJECTS.agentChatThread.views.open;

describe('buildInboxThreadViewSortsToCreate', () => {
  it('should sort only the inbox thread views that have no sort', () => {
    const viewSortsToCreate = buildInboxThreadViewSortsToCreate({
      flatViews: [
        {
          universalIdentifier: OPEN_VIEW.universalIdentifier,
          objectMetadataUniversalIdentifier: INBOX_THREAD_OBJECT,
          type: ViewType.LIST,
          viewSortUniversalIdentifiers: [],
        },
        {
          universalIdentifier: 'channel-view',
          objectMetadataUniversalIdentifier: INBOX_THREAD_OBJECT,
          type: ViewType.LIST,
          viewSortUniversalIdentifiers: [],
        },
        {
          universalIdentifier: 'already-sorted-view',
          objectMetadataUniversalIdentifier: INBOX_THREAD_OBJECT,
          type: ViewType.TABLE,
          viewSortUniversalIdentifiers: ['existing-view-sort'],
        },
        {
          universalIdentifier: 'record-page-fields-view',
          objectMetadataUniversalIdentifier: INBOX_THREAD_OBJECT,
          type: ViewType.FIELDS_WIDGET,
          viewSortUniversalIdentifiers: [],
        },
        {
          universalIdentifier: 'company-view',
          objectMetadataUniversalIdentifier:
            STANDARD_OBJECTS.company.universalIdentifier,
          type: ViewType.TABLE,
          viewSortUniversalIdentifiers: [],
        },
      ],
      twentyStandardApplicationUniversalIdentifier: TWENTY_STANDARD_APPLICATION,
      workspaceCustomApplicationUniversalIdentifier:
        WORKSPACE_CUSTOM_APPLICATION,
      now: '2026-12-11T00:00:00.000Z',
    });

    expect(viewSortsToCreate).toMatchObject([
      {
        universalIdentifier:
          OPEN_VIEW.viewSorts.lastActivityAtDescending.universalIdentifier,
        viewUniversalIdentifier: OPEN_VIEW.universalIdentifier,
        applicationUniversalIdentifier: TWENTY_STANDARD_APPLICATION,
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECTS.agentChatThread.fields.lastActivityAt
            .universalIdentifier,
        direction: ViewSortDirection.DESC,
      },
      {
        viewUniversalIdentifier: 'channel-view',
        applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECTS.agentChatThread.fields.lastActivityAt
            .universalIdentifier,
        direction: ViewSortDirection.DESC,
      },
    ]);
    expect(viewSortsToCreate).toHaveLength(2);
  });
});
