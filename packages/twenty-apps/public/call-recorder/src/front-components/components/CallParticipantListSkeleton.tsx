import { useTranslate } from 'twenty-sdk/front-component';
import { themeCssVariables } from 'twenty-ui/theme';

import { StyledChipSkeleton } from 'src/front-components/components/StyledChipSkeleton';

export const CallParticipantListSkeleton = () => {
  const { t } = useTranslate();

  return (
    <StyledChipSkeleton
      aria-busy
      aria-label={t('Loading call participants')}
      $width={themeCssVariables.spacing[24]}
    />
  );
};
