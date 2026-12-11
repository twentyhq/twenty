import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { InlineBanner } from 'twenty-ui/components/feedback';

import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const CampaignMissingSenderBanner = () => {
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();
  const canAddEmailChannel = useHasPermissionFlag(PermissionFlagType.WORKSPACE);

  return (
    <InlineBanner
      embedded
      status="info"
      action={
        canAddEmailChannel && (
          <InlineBanner.Action
            onClick={() => navigateSettings(SettingsPath.NewEmailGroupChannel)}
          >{t`Add email channel`}</InlineBanner.Action>
        )
      }
    >
      {canAddEmailChannel
        ? t`Add an email address to send this campaign from.`
        : t`Ask a workspace admin to add a sender.`}
    </InlineBanner>
  );
};
