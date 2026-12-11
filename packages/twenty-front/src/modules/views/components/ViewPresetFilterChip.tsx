import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { VIEW_PRESET_FILTER_LABELS } from '@/views/constants/ViewPresetFilterLabels';
import { useLingui } from '@lingui/react/macro';
import { type ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconFilter } from 'twenty-ui/icon';

type ViewPresetFilterChipProps = {
  presetFilter: `${ViewPresetFilter}`;
};

export const ViewPresetFilterChip = ({
  presetFilter,
}: ViewPresetFilterChipProps) => {
  const { t } = useLingui();

  const { labelKey, labelValue } = VIEW_PRESET_FILTER_LABELS[presetFilter];

  return (
    <SortOrFilterChip
      labelKey={t(labelKey)}
      labelValue={isDefined(labelValue) ? `: ${t(labelValue)}` : ''}
      Icon={IconFilter}
      isClickable={false}
      type="filter"
    />
  );
};
