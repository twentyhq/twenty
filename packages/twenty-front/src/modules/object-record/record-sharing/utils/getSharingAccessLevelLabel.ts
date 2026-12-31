import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';

export const getSharingAccessLevelLabel = <TAccessLevel extends string>({
  accessLevels,
  value,
}: {
  accessLevels: Pick<SharingAccessLevels<TAccessLevel>, 'options'>;
  value: TAccessLevel;
}) => {
  const option = accessLevels.options.find((option) => option.value === value);

  return isDefined(option) ? t(option.label) : undefined;
};
