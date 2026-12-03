import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { type ConnectedAccountGroup } from '@/settings/app-preferences/types/ConnectedAccountGroup';

export const getAccountGroupConnectionProviderLogoUrl = ({
  group,
  applicationsWithPreferences,
}: {
  group: Pick<
    ConnectedAccountGroup<Pick<ConnectedAccount, 'connectionProviderId'>>,
    'appAccounts'
  >;
  applicationsWithPreferences: {
    connectionProviders: Pick<
      ApplicationWithPreferences['connectionProviders'][number],
      'id' | 'logoUrl'
    >[];
  }[];
}): string | null | undefined =>
  applicationsWithPreferences
    .flatMap(({ connectionProviders }) => connectionProviders)
    .find(({ id }) => id === group.appAccounts[0]?.connectionProviderId)
    ?.logoUrl;
