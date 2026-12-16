import { getBuiltInAccountAppConfigurationLinks } from '@/settings/app-preferences/utils/getBuiltInAccountAppConfigurationLinks';
import { type SettingsApplicationConfigurationLink } from '@/settings/applications/components/SettingsApplicationConfigurationSection';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useLingui } from '@lingui/react/macro';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useBuiltInAccountAppConfigurationLinks =
  (): SettingsApplicationConfigurationLink[] => {
    const { t } = useLingui();
    const canManageWorkspace = useHasPermissionFlag(
      PermissionFlagType.WORKSPACE,
    );

    if (!canManageWorkspace) {
      return [];
    }

    return getBuiltInAccountAppConfigurationLinks().map((link) => ({
      ...link,
      title: t(link.title),
    }));
  };
