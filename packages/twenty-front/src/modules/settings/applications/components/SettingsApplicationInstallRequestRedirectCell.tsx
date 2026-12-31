import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';

export const SettingsApplicationInstallRequestRedirectCell = ({
  item: { redirectUris },
}: {
  item: Pick<SettingsApplicationInstallRequest, 'redirectUris'>;
}) => {
  const redirectHosts = redirectUris
    .map((redirectUri) => getUrlSafely(redirectUri)?.host)
    .filter(isDefined);

  return (
    <OverflowingTextWithTooltip text={[...new Set(redirectHosts)].join(', ')} />
  );
};
