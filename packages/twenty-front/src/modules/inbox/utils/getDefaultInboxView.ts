import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { type View } from '@/views/types/View';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const getDefaultInboxView = <
  TView extends Pick<
    View,
    'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
  >,
>({
  views,
  isChannel,
}: {
  views: TView[];
  isChannel: boolean;
}) => {
  const openPreset = isChannel
    ? ViewPresetFilter.INBOX_CHANNEL_OPEN
    : ViewPresetFilter.INBOX_OPEN;

  return (
    views.find(
      (view) =>
        view.presetFilter === openPreset &&
        !isNonEmptyArray(view.viewFilters) &&
        !isNonEmptyString(view.anyFieldFilterValue),
    ) ?? views[0]
  );
};
