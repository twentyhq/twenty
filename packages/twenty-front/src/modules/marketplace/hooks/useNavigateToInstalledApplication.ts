import { useLazyQuery } from '@apollo/client/react';
import { useCallback } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { MyApplicationPreferencesDocument } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const useNavigateToInstalledApplication = () => {
  const navigateSettings = useNavigateSettings();
  const [findMyApplicationPreferences] = useLazyQuery(
    MyApplicationPreferencesDocument,
    { fetchPolicy: 'network-only' },
  );

  const navigateToInstalledApplication = useCallback(
    async (applicationId: string) => {
      const hasConnectionProviderToConnect =
        await findMyApplicationPreferences()
          .then(({ data }) =>
            isNonEmptyArray(
              data?.myApplicationPreferences.find(
                (applicationPreferences) =>
                  applicationPreferences.applicationId === applicationId,
              )?.connectionProviders,
            ),
          )
          .catch(() => false);

      navigateSettings(
        hasConnectionProviderToConnect
          ? SettingsPath.AppPreferencesApp
          : SettingsPath.ApplicationDetail,
        { applicationId },
      );
    },
    [findMyApplicationPreferences, navigateSettings],
  );

  return { navigateToInstalledApplication };
};
