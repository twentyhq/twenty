import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
// Christmas: remove with the theme
import { christmasIsActiveState } from '@/christmas/states/christmasIsActiveState';
// Salesfarce: remove with the theme
import { salesfarceIsActiveState } from '@/salesfarce/states/salesfarceIsActiveState';
import { useUpdateWorkspaceMemberSettings } from '@/workspace-member/hooks/useUpdateWorkspaceMemberSettings';
import { persistedColorSchemeState } from '@/ui/theme/states/persistedColorSchemeState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

import { useToast } from 'twenty-ui/components/feedback';
import {
  type IconComponent,
  IconMoon,
  IconSun,
  IconSunMoon,
} from 'twenty-ui/icon';
import { type ColorScheme } from '@/ui/theme/types/ColorScheme';
// Salesfarce: remove with the theme
import { reloadWindow } from '~/utils/reloadWindow';

export const useColorScheme = () => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const store = useStore();

  const { updateWorkspaceMemberSettings } = useUpdateWorkspaceMemberSettings();
  const { enqueueToast } = useToast();

  const colorScheme =
    currentWorkspaceMember?.colorScheme ?? doNotTranslate('System');

  const setColorScheme = useCallback(
    async (value: ColorScheme) => {
      const workspaceMember = store.get(currentWorkspaceMemberState.atom);

      if (!isDefined(workspaceMember)) {
        return;
      }

      const previousPersistedColorScheme = store.get(
        persistedColorSchemeState.atom,
      );

      store.set(currentWorkspaceMemberState.atom, {
        ...workspaceMember,
        colorScheme: value,
      });
      store.set(persistedColorSchemeState.atom, value);

      try {
        await updateWorkspaceMemberSettings({
          workspaceMemberId: workspaceMember.id,
          update: {
            colorScheme: value,
          },
        });

        // Salesfarce: remove with the theme
        if (store.get(salesfarceIsActiveState.atom)) {
          reloadWindow();
        }

        // Christmas: remove with the theme
        if (store.get(christmasIsActiveState.atom)) {
          reloadWindow();
        }
      } catch (error) {
        const latestWorkspaceMember = store.get(
          currentWorkspaceMemberState.atom,
        );

        if (
          latestWorkspaceMember?.id === workspaceMember.id &&
          latestWorkspaceMember.colorScheme === value
        ) {
          store.set(currentWorkspaceMemberState.atom, {
            ...latestWorkspaceMember,
            colorScheme: workspaceMember.colorScheme,
          });
          store.set(
            persistedColorSchemeState.atom,
            previousPersistedColorScheme,
          );
        }

        enqueueToast(getToastOptionsFromError({ error }));
      }
    },
    [store, updateWorkspaceMemberSettings, enqueueToast],
  );

  const colorSchemeList: Array<{
    id: ColorScheme;
    icon: IconComponent;
  }> = [
    {
      id: 'System',
      icon: IconSunMoon,
    },
    {
      id: 'Dark',
      icon: IconMoon,
    },
    {
      id: 'Light',
      icon: IconSun,
    },
  ];

  return {
    colorScheme,
    setColorScheme,
    colorSchemeList,
  };
};
