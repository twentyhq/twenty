import { ApplicationDisplay } from '@/applications/components/ApplicationDisplay';
import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Tag, type TagColor } from 'twenty-ui/primitives/data-display';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

export const SettingsApplicationInstallRequestAppCell = ({
  item: { applicationRegistration },
}: {
  item: Pick<SettingsApplicationInstallRequest, 'applicationRegistration'>;
}) => {
  const { t } = useLingui();
  const { name, logoUrl, isVerified, isClaimingVerifiedClientName } =
    applicationRegistration;

  const getVerification = (): { color: TagColor; tooltip: string } => {
    if (isVerified) {
      return {
        color: 'green',
        tooltip: t`Registered with Twenty as the official ${name}`,
      };
    }

    if (isClaimingVerifiedClientName) {
      return {
        color: 'orange',
        tooltip: t`This app calls itself ${name}, but Twenty could not confirm it is.`,
      };
    }

    return {
      color: 'gray',
      tooltip: t`This app chose its own name and logo. Check where it redirects.`,
    };
  };
  const verification = getVerification();

  return (
    <StyledContainer>
      <ApplicationDisplay application={{ name, logoUrl }} />
      <Tooltip content={verification.tooltip}>
        <Tag color={verification.color} truncate={false}>
          {isVerified ? t`Verified` : t`Unverified`}
        </Tag>
      </Tooltip>
    </StyledContainer>
  );
};
