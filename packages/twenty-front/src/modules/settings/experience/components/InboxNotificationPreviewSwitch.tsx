import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { getEffectiveInboxPreferences } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconEye } from 'twenty-ui/icon';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { useInboxMemberPreferences } from '@/settings/experience/hooks/useInboxMemberPreferences';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { UPDATE_INBOX_NOTIFICATION_SETTINGS } from '@/web-push/graphql/mutations/updateInboxNotificationSettings';
import {
  type UpdateInboxNotificationSettingsInput,
  type UserWorkspace,
} from '~/generated-metadata/graphql';

type InboxNotificationSettings = Pick<
  UserWorkspace,
  'isInboxNotificationPreviewEnabled'
>;

export const InboxNotificationPreviewSwitch = () => {
  const { t } = useLingui();
  const [currentUserWorkspace, setCurrentUserWorkspace] = useAtomState(
    currentUserWorkspaceState,
  );
  const { memberPreferences } = useInboxMemberPreferences();
  const [updateInboxNotificationSettings] = useMutation<
    { updateInboxNotificationSettings: InboxNotificationSettings },
    { input: UpdateInboxNotificationSettingsInput }
  >(UPDATE_INBOX_NOTIFICATION_SETTINGS);

  if (!isDefined(currentUserWorkspace)) {
    return null;
  }

  const isAnyPushEnabled = Object.values(
    getEffectiveInboxPreferences({
      preferences: { member: memberPreferences },
      channelId: null,
    }),
  ).some(({ push }) => push);

  const saveInboxNotificationPreview = async (isChecked: boolean) => {
    const { data } = await updateInboxNotificationSettings({
      variables: { input: { isInboxNotificationPreviewEnabled: isChecked } },
    });

    const savedSettings = data?.updateInboxNotificationSettings;

    if (!isDefined(savedSettings)) {
      return;
    }

    setCurrentUserWorkspace((previousUserWorkspace) => {
      if (!isDefined(previousUserWorkspace)) {
        return previousUserWorkspace;
      }

      return {
        ...previousUserWorkspace,
        isInboxNotificationPreviewEnabled:
          savedSettings.isInboxNotificationPreviewEnabled,
      };
    });
  };

  return (
    <SettingsOptionCardContentSwitch
      Icon={IconEye}
      title={t`Show message preview`}
      description={t`Show the sender, chat and message text in push notifications`}
      checked={currentUserWorkspace.isInboxNotificationPreviewEnabled ?? true}
      disabled={!isAnyPushEnabled}
      onChange={(isChecked) => void saveInboxNotificationPreview(isChecked)}
    />
  );
};
