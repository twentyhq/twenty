import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined, isWidgetViewType } from 'twenty-shared/utils';

import { buildInboxThreadViewSortToCreate } from 'src/engine/metadata-modules/agent-chat-channel/utils/build-inbox-thread-view-sort-to-create.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';

const STANDARD_VIEW_SORT_UNIVERSAL_IDENTIFIER_BY_VIEW_UNIVERSAL_IDENTIFIER =
  new Map<string, string>(
    Object.values(STANDARD_OBJECTS.agentChatThread.views).map(
      ({ universalIdentifier, viewSorts }) => [
        universalIdentifier,
        viewSorts.lastActivityAtDescending.universalIdentifier,
      ],
    ),
  );

export const buildInboxThreadViewSortsToCreate = ({
  flatViews,
  twentyStandardApplicationUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
  now,
}: {
  flatViews: Pick<
    FlatView,
    | 'universalIdentifier'
    | 'objectMetadataUniversalIdentifier'
    | 'type'
    | 'viewSortUniversalIdentifiers'
  >[];
  twentyStandardApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  now: string;
}): (UniversalFlatViewSort & { id: string })[] =>
  flatViews
    .filter(
      ({ objectMetadataUniversalIdentifier, type, viewSortUniversalIdentifiers }) =>
        objectMetadataUniversalIdentifier ===
          STANDARD_OBJECTS.agentChatThread.universalIdentifier &&
        !isWidgetViewType(type) &&
        viewSortUniversalIdentifiers.length === 0,
    )
    .map(({ universalIdentifier: viewUniversalIdentifier }) => {
      const standardViewSortUniversalIdentifier =
        STANDARD_VIEW_SORT_UNIVERSAL_IDENTIFIER_BY_VIEW_UNIVERSAL_IDENTIFIER.get(
          viewUniversalIdentifier,
        );

      if (!isDefined(standardViewSortUniversalIdentifier)) {
        return buildInboxThreadViewSortToCreate({
          viewUniversalIdentifier,
          applicationUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          createdAt: now,
        });
      }

      return {
        ...buildInboxThreadViewSortToCreate({
          viewUniversalIdentifier,
          applicationUniversalIdentifier:
            twentyStandardApplicationUniversalIdentifier,
          createdAt: now,
        }),
        universalIdentifier: standardViewSortUniversalIdentifier,
      };
    });
