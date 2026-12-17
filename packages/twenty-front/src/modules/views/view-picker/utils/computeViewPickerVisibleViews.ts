import { isArray, isString } from '@sniptt/guards';
import {
  StandardObjectNameSingular,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type View } from '@/views/types/View';
import { ViewKey } from '@/views/types/ViewKey';

export const computeViewPickerVisibleViews = <
  TView extends Pick<View, 'id' | 'key' | 'viewFilters'>,
>({
  views,
  currentViewId,
  objectMetadataItem,
  accessibleChannels,
}: {
  views: TView[];
  currentViewId?: string;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'nameSingular'> & {
    fields: Pick<FieldMetadataItem, 'id' | 'name'>[];
  };
  accessibleChannels: Pick<AiChatChannel, 'id'>[];
}): TView[] => {
  let scopedViews = views;

  // TODO(@bosiraphael): Remove this temporary override once Inbox passes channel-scoped views to the picker.
  if (
    objectMetadataItem.nameSingular === StandardObjectNameSingular.InboxThread
  ) {
    const channelField = objectMetadataItem.fields.find(
      (field) => field.name === 'channelId',
    );
    const currentView = views.find((view) => view.id === currentViewId);

    if (!isDefined(channelField) || !isDefined(currentView)) {
      return [];
    }

    const getChannelId = (view: TView) => {
      for (const filter of view.viewFilters) {
        if (
          filter.fieldMetadataId !== channelField.id ||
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

    const channelId = getChannelId(currentView);

    if (
      isDefined(channelId) &&
      !accessibleChannels.some((channel) => channel.id === channelId)
    ) {
      return [];
    }

    scopedViews = views.filter((view) => getChannelId(view) === channelId);
  }

  if (!scopedViews.some((view) => view.key !== ViewKey.INDEX)) {
    return scopedViews;
  }

  return scopedViews.filter(
    (view) =>
      view.key !== ViewKey.INDEX ||
      (isDefined(currentViewId) && view.id === currentViewId),
  );
};
