import { useUpdateGettingStarted } from '@/getting-started/hooks/useUpdateGettingStarted';
import { getGettingStartedSnoozedUntil } from '@/getting-started/utils/getGettingStartedSnoozedUntil';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { useDefaultHomePagePath } from '@/navigation/hooks/useDefaultHomePagePath';
import { billingHasPaymentMethodSelector } from '@/settings/billing/states/billingHasPaymentMethodSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { useNavigate } from 'react-router-dom';
import { IconEyeOff, IconZzz } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { type UpdateGettingStartedInput } from '~/generated-metadata/graphql';

export const GettingStartedSnoozeAndHideButtons = () => {
  const { t } = useLingui();
  const { updateGettingStarted, isSaving } = useUpdateGettingStarted();
  const { timeZone } = useDateTimeFormat();
  const navigate = useNavigate();
  const { defaultHomePagePath } = useDefaultHomePagePath();
  const billingHasPaymentMethod = useAtomStateValue(
    billingHasPaymentMethodSelector,
  );
  const canHide = billingHasPaymentMethod !== false;

  const updateAndNavigateHome = async (input: UpdateGettingStartedInput) => {
    const isUpdated = await updateGettingStarted(input);

    if (isUpdated) {
      navigate(defaultHomePagePath);
    }
  };

  return (
    <>
      <Button
        size="sm"
        startIcon={<IconZzz />}
        disabled={isSaving}
        onClick={() =>
          void updateAndNavigateHome({
            snoozedUntil: getGettingStartedSnoozedUntil({
              now: new Date(),
              timeZone,
            }),
          })
        }
      >
        {t`Snooze`}
      </Button>
      {canHide && (
        <Button
          size="sm"
          startIcon={<IconEyeOff />}
          disabled={isSaving}
          onClick={() => void updateAndNavigateHome({ isHidden: true })}
        >
          {t`Hide for good`}
        </Button>
      )}
    </>
  );
};
