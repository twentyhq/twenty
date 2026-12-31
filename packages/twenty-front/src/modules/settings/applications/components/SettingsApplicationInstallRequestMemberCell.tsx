import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { getApplicationConnectedMemberName } from '@/settings/applications/utils/getApplicationConnectedMemberName';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';

export const SettingsApplicationInstallRequestMemberCell = ({
  item: installRequest,
}: {
  item: SettingsApplicationInstallRequest;
}) => (
  <OverflowingTextWithTooltip
    text={getApplicationConnectedMemberName(installRequest)}
  />
);
