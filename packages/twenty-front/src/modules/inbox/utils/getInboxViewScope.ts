import {
  isArray,
  isNonEmptyArray,
  isNonEmptyString,
  isString,
} from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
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
  channelField,
}: {
  views: TView[];
  viewId: string | null;
  channels: Pick<AiChatChannel, 'id' | 'name' | 'isAccessible'>[] | null;
  channelField?: Pick<FieldMetadataItem, 'id' | 'label'>;
}) => {
  if (!isDefined(channelField)) {
    return;
  }

  const getChannelFilter = (view: TView) => {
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
        return { channelId: value[0], filter };
      }
    }
  };

  const candidates = views.map((view) => ({
    view,
    membership: getChannelFilter(view),
  }));
  const selected = candidates.find(
    ({ view }) => view.id === viewId,
  )?.membership;
  const channelId = selected?.channelId;
  const channel = channels?.find(
    ({ id, isAccessible }) => id === channelId && isAccessible,
  );

  if (isDefined(channelId) && isDefined(channels) && !isDefined(channel)) {
    return;
  }

  const viewsInScope = candidates
    .filter((candidate) => candidate.membership?.channelId === channelId)
    .map(({ view, membership }) => {
      if (!isDefined(membership)) {
        return view;
      }

      return {
        ...view,
        viewFilters: view.viewFilters.filter(
          (filter) => filter.id !== membership.filter.id,
        ),
      };
    });
  const visibleViews = computeViewPickerVisibleViews({
    views: viewsInScope,
    currentViewId: viewId ?? undefined,
  });
  const openPreset = isDefined(channelId)
    ? ViewPresetFilter.INBOX_CHANNEL_OPEN
    : ViewPresetFilter.INBOX_OPEN;
  const getDefaultView = (availableViews: TView[]) =>
    availableViews.find(
      (view) =>
        view.presetFilter === openPreset &&
        !isNonEmptyArray(view.viewFilters) &&
        !isNonEmptyString(view.anyFieldFilterValue),
    ) ?? availableViews[0];

  const currentView = isDefined(viewId)
    ? visibleViews.find((view) => view.id === viewId)
    : getDefaultView(visibleViews);

  if (!isDefined(currentView)) {
    return;
  }

  const getLockedFilter = (): RecordFilter | undefined => {
    if (!isDefined(selected)) {
      return;
    }

    return {
      id: selected.filter.id,
      fieldMetadataId: channelField.id,
      operand: selected.filter.operand,
      value: selected.filter.value,
      type: 'UUID',
      label: channelField.label,
      displayValue: channel?.name ?? '',
    };
  };

  return {
    views: visibleViews,
    currentView,
    fallbackViewId: getDefaultView(
      visibleViews.filter((view) => view.id !== currentView.id),
    )?.id,
    channel,
    reservedFieldMetadataId: channelField.id,
    lockedFilter: getLockedFilter(),
  };
};
