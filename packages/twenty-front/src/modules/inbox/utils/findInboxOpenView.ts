import { isNonEmptyString } from '@sniptt/guards';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';
import { getSingleUuidFromViewFilters } from '@/views/utils/getSingleUuidFromViewFilters';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const findInboxOpenView = ({
  views,
  channelId,
  channelFieldId,
}: {
  views: Pick<
    View,
    | 'id'
    | 'universalIdentifier'
    | 'presetFilter'
    | 'isPrivate'
    | 'anyFieldFilterValue'
    | 'viewFilters'
  >[];
  channelId?: string;
  channelFieldId?: string;
}) => {
  if (!isDefined(channelId)) {
    return views.find(
      (view) =>
        view.universalIdentifier ===
        STANDARD_OBJECTS.inboxThread.views.open.universalIdentifier,
    );
  }

  if (!isDefined(channelFieldId)) {
    return;
  }

  return views.find(
    (view) =>
      view.presetFilter === ViewPresetFilter.INBOX_CHANNEL_OPEN &&
      !view.isPrivate &&
      !isNonEmptyString(view.anyFieldFilterValue) &&
      view.viewFilters.length === 1 &&
      getSingleUuidFromViewFilters({
        view,
        fieldMetadataId: channelFieldId,
      }) === channelId,
  );
};
