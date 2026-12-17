import { useImpersonationSession } from '@/auth/hooks/useImpersonationSession';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { isImpersonatingState } from '@/auth/states/isImpersonatingState';
import { InformationBanner } from '@/information-banner/components/InformationBanner';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { IconLogout } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

export const InformationBannerIsImpersonating = () => {
  const { t } = useLingui();
  const currentUser = useAtomStateValue(currentUserState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const isImpersonating = useAtomStateValue(isImpersonatingState);

  const { stopImpersonating } = useImpersonationSession();

  if (
    !isDefined(currentUser) ||
    !isDefined(currentWorkspaceMember) ||
    !isImpersonating
  ) {
    return null;
  }

  const impersonatedUser = `${currentWorkspaceMember.name.firstName} ${currentWorkspaceMember.name.lastName} (${currentUser.email})`;

  return (
    <InformationBanner
      componentInstanceId="information-banner-is-impersonating"
      message={t`Logged in as ${impersonatedUser}`}
      buttonTitle={t`Stop impersonating`}
      buttonIcon={IconLogout}
      buttonOnClick={stopImpersonating}
    />
  );
};
