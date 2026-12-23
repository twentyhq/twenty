import { useLingui } from '@lingui/react/macro';

import { CHRISTMAS_BADGE_CLASS_NAME } from '@/christmas/constants/ChristmasBadgeClassName';
import '@/christmas/styles/christmas-badge.css';

export const ChristmasBadge = () => {
  const { t } = useLingui();

  return (
    <span className={CHRISTMAS_BADGE_CLASS_NAME}>{t`Nice list only`}</span>
  );
};
