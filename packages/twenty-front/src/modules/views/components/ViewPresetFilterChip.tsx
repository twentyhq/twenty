import { SortOrFilterChip } from '@/views/components/SortOrFilterChip';
import { getViewPresetFilterLabel } from '@/views/utils/getViewPresetFilterLabel';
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

  const { labelKey, labelValue } = getViewPresetFilterLabel(presetFilter);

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
