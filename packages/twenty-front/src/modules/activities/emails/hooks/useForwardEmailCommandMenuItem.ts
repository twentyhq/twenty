import { useMemo } from 'react';

import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { type EmailThreadMessageWithSender } from '@/activities/emails/types/EmailThreadMessageWithSender';
import { getForwardedEmailBody } from '@/activities/emails/utils/getForwardedEmailBody';
import { getPrefixedEmailSubject } from '@/activities/emails/utils/getPrefixedEmailSubject';
import { getReplySenderConnectedAccountId } from '@/activities/emails/utils/getReplySenderConnectedAccountId';
import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useOpenComposeEmailInSidePanel } from '@/side-panel/hooks/useOpenComposeEmailInSidePanel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined, isFieldValueRestricted } from 'twenty-shared/utils';
import { IconArrowForwardUp } from 'twenty-ui/icon';
import {
  EngineComponentKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const useForwardEmailCommandMenuItem = ({
  messages,
  threadConnectedAccountId,
}: {
  messages: EmailThreadMessageWithSender[];
  threadConnectedAccountId: string | null;
}): WidgetCommandMenuItem | null => {
  const { t } = useLingui();
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const hasSendPermission = useHasPermissionFlag(
    PermissionFlagType.SEND_EMAIL_TOOL,
  );
  const { openComposeEmailInSidePanel } = useOpenComposeEmailInSidePanel();
  const navigateSettings = useNavigateSettings();

  const forwardedMessage = messages.findLast((message) => !message.isDraft);

  return useMemo(() => {
    if (
      !hasSendPermission ||
      !isDefined(forwardedMessage) ||
      isFieldValueRestricted(forwardedMessage.text)
    ) {
      return null;
    }

    const senderConnectedAccountId = getReplySenderConnectedAccountId({
      threadConnectedAccountId: threadConnectedAccountId ?? '',
      connectedAccounts: myConnectedAccounts ?? [],
    });

    return {
      id: 'forward',
      label: t`Forward`,
      Icon: IconArrowForwardUp,
      disabled: !isDefined(myConnectedAccounts),
      onClick: () => {
        if (!isNonEmptyString(senderConnectedAccountId)) {
          navigateSettings(SettingsPath.AppPreferencesNewAccount);

          return;
        }

        openComposeEmailInSidePanel({
          connectedAccountId: senderConnectedAccountId,
          defaultSubject: getPrefixedEmailSubject({
            subject: forwardedMessage.subject ?? '',
            prefix: doNotTranslate('Fwd: '),
          }),
          defaultBody: getForwardedEmailBody(forwardedMessage),
          pageTitle: t`Forward`,
          pageIcon: IconArrowForwardUp,
        });
      },
      replacedEngineComponentKey: EngineComponentKey.REPLY_TO_EMAIL_THREAD,
    };
  }, [
    hasSendPermission,
    forwardedMessage,
    threadConnectedAccountId,
    myConnectedAccounts,
    navigateSettings,
    openComposeEmailInSidePanel,
    t,
  ]);
};
