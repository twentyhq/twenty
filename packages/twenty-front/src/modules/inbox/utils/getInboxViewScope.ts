import {
  isArray,
  isNonEmptyArray,
  isNonEmptyString,
  isString,
} from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type View } from '@/views/types/View';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const getInboxViewScope = <
  TView extends Pick<
    View,
    'id' | 'key' | 'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
  >,
>({
  views,
  viewId,
  channels,
  channelFieldMetadataId,
}: {
  views: TView[];
  viewId: string | null;
  channels: Pick<AiChatChannel, 'id' | 'isAccessible'>[] | null;
  channelFieldMetadataId?: string;
}) => {
  if (!isDefined(channelFieldMetadataId)) {
    return;
  }

  const getChannelId = (view: TView) => {
    for (const filter of view.viewFilters) {
      if (
        filter.fieldMetadataId !== channelFieldMetadataId ||
        filter.operand !== ViewFilterOperand.IS ||
        isDefined(filter.viewFilterGroupId)
      ) {
        continue;
      }

      const value = parseJson<unknown>(filter.value);

      if (
        isArray(value) &&
        value.length === 1 &&
        isString(value[0]) &&
        isValidUuid(value[0])
      ) {
        return value[0];
      }
    }
  };

  const selectedView = views.find((view) => view.id === viewId);

  if (isDefined(viewId) && !isDefined(selectedView)) {
    return;
  }

  const channelId = isDefined(selectedView)
    ? getChannelId(selectedView)
    : undefined;

  if (isDefined(channelId) && !isDefined(channels)) {
    return null;
  }

  if (
    isDefined(channelId) &&
    !channels?.some(
      (channel) => channel.id === channelId && channel.isAccessible,
    )
  ) {
    return;
  }

  const visibleViews = computeViewPickerVisibleViews({
    views: views.filter((view) => getChannelId(view) === channelId),
    currentViewId: viewId ?? undefined,
  });

  const currentView =
    selectedView ??
    visibleViews.find(
      (view) =>
        view.presetFilter === ViewPresetFilter.INBOX_OPEN &&
        !isNonEmptyArray(view.viewFilters) &&
        !isNonEmptyString(view.anyFieldFilterValue),
    ) ??
    visibleViews[0];

  if (!isDefined(currentView)) {
    return;
  }

  return { currentView, views: visibleViews };
};
