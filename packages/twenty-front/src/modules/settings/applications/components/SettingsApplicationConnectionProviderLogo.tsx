import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { isNonEmptyString } from '@sniptt/guards';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type SettingsApplicationConnectionProviderLogoProps = {
  connectionProvider: Pick<
    ApplicationWithPreferences['connectionProviders'][number],
    'displayName' | 'logoUrl'
  >;
};

export const SettingsApplicationConnectionProviderLogo = ({
  connectionProvider: { displayName, logoUrl },
}: SettingsApplicationConnectionProviderLogoProps) => {
  if (!isNonEmptyString(logoUrl)) {
    return null;
  }

  return (
    <Avatar
      shape="square"
      variant="outline"
      size="md"
      src={getAbsoluteImageUrl(logoUrl)}
      name={displayName}
      imageProps={{ alt: displayName }}
    />
  );
};
