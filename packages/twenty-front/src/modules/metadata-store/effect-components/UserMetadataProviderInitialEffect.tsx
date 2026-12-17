import { useIsLogged } from '@/auth/hooks/useIsLogged';
import { buildInboxAttentionPreferences } from '@/settings/experience/utils/buildInboxAttentionPreferences';
import { buildCurrentWorkspaceMember } from '@/workspace-member/utils/buildCurrentWorkspaceMember';
import { availableWorkspacesState } from '@/auth/states/availableWorkspacesState';
import { currentUserState } from '@/auth/states/currentUserState';
import {
  type CurrentUserWorkspace,
  currentUserWorkspaceState,
} from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceDeletedMembersState } from '@/auth/states/currentWorkspaceDeletedMembersState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { useInitializeFormatPreferences } from '@/localization/hooks/useInitializeFormatPreferences';
import { getDateFnsLocale } from '@/ui/field/display/utils/getDateFnsLocale';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { enUS } from 'date-fns/locale';
import { useStore } from 'jotai';
import { useCallback, useEffect, useState } from 'react';
import { type APP_LOCALES } from 'twenty-shared/translations';
import { isDefined } from 'twenty-shared/utils';
import { useQuery } from '@apollo/client/react';
import { GetCurrentUserDocument } from '~/generated-metadata/graphql';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

export const UserMetadataProviderInitialEffect = () => {
  const isLogged = useIsLogged();
  const store = useStore();
  const [isInitialized, setIsInitialized] = useState(false);

  const setCurrentUser = useSetAtomState(currentUserState);
  const setCurrentWorkspace = useSetAtomState(currentWorkspaceState);
  const setCurrentUserWorkspace = useSetAtomState(currentUserWorkspaceState);
  const setAvailableWorkspaces = useSetAtomState(availableWorkspacesState);
  const setCurrentWorkspaceMember = useSetAtomState(
    currentWorkspaceMemberState,
  );
  const setCurrentWorkspaceMembers = useSetAtomState(
    currentWorkspaceMembersState,
  );
  const setCurrentWorkspaceDeletedMembers = useSetAtomState(
    currentWorkspaceDeletedMembersState,
  );
  const setIsCurrentUserLoaded = useSetAtomState(isCurrentUserLoadedState);

  const { initializeFormatPreferences } = useInitializeFormatPreferences();

  const updateLocaleCatalog = useCallback(
    async (newLocale: keyof typeof APP_LOCALES) => {
      const localeValue = store.get(dateLocaleState.atom);
      if (localeValue.locale !== newLocale) {
        getDateFnsLocale(newLocale).then((localeCatalog) => {
          const newValue = {
            locale: newLocale,
            localeCatalog: localeCatalog || enUS,
          };
          store.set(dateLocaleState.atom, newValue);
        });
      }
    },
    [store],
  );

  const shouldSkipUserQuery = !isLogged;

  const { data: userQueryData, loading: userQueryLoading } = useQuery(
    GetCurrentUserDocument,
    {
      skip: shouldSkipUserQuery,
      fetchPolicy: 'network-only',
    },
  );

  useEffect(() => {
    if (isInitialized) {
      return;
    }

    if (!isLogged) {
      setIsCurrentUserLoaded(true);
      setIsInitialized(true);
      return;
    }

    if (userQueryLoading || !isDefined(userQueryData?.currentUser)) {
      return;
    }

    const { workspaceMember: member, ...user } = userQueryData.currentUser;
    const workspaceMember = buildCurrentWorkspaceMember(member);

    setCurrentUser(user);

    if (isDefined(user.currentWorkspace)) {
      setCurrentWorkspace({
        ...user.currentWorkspace,
        defaultRole: user.currentWorkspace.defaultRole ?? null,
        workspaceCustomApplication:
          user.currentWorkspace.workspaceCustomApplication ?? null,
      });
    }

    if (isDefined(user.currentUserWorkspace)) {
      setCurrentUserWorkspace({
        permissionFlags: user.currentUserWorkspace.permissionFlags ?? [],
        twoFactorAuthenticationMethodSummary:
          user.currentUserWorkspace.twoFactorAuthenticationMethodSummary ?? [],
        objectRecordsPermissions:
          (user.currentUserWorkspace
            .objectRecordsPermissions as CurrentUserWorkspace['objectRecordsPermissions']) ??
          [],
        isImpersonating: user.currentUserWorkspace.isImpersonating ?? false,
        isInboxNotificationPreviewEnabled:
          user.currentUserWorkspace.isInboxNotificationPreviewEnabled,
        inboxAttentionPreferences: isDefined(
          user.currentUserWorkspace.inboxAttentionPreferences,
        )
          ? buildInboxAttentionPreferences(
              user.currentUserWorkspace.inboxAttentionPreferences,
            )
          : undefined,
      });
    }

    const { workspaceMembers, deletedWorkspaceMembers, availableWorkspaces } =
      user;

    setCurrentWorkspaceMember(workspaceMember);

    if (isDefined(workspaceMember)) {
      updateLocaleCatalog(workspaceMember.locale);
      initializeFormatPreferences(workspaceMember);
      dynamicActivate(workspaceMember.locale);
    }

    if (isDefined(workspaceMembers)) {
      setCurrentWorkspaceMembers(workspaceMembers);
    }

    if (isDefined(deletedWorkspaceMembers)) {
      setCurrentWorkspaceDeletedMembers(deletedWorkspaceMembers);
    }

    if (isDefined(availableWorkspaces)) {
      setAvailableWorkspaces(availableWorkspaces);
    }

    setIsCurrentUserLoaded(true);
    setIsInitialized(true);
  }, [
    isInitialized,
    isLogged,
    userQueryLoading,
    userQueryData?.currentUser,
    setCurrentUser,
    setCurrentUserWorkspace,
    setCurrentWorkspaceMembers,
    setAvailableWorkspaces,
    setCurrentWorkspace,
    setCurrentWorkspaceMember,
    initializeFormatPreferences,
    setCurrentWorkspaceDeletedMembers,
    updateLocaleCatalog,
    setIsCurrentUserLoaded,
  ]);

  return null;
};
