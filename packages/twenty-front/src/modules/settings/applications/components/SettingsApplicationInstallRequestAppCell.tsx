import { ApplicationDisplay } from '@/applications/components/ApplicationDisplay';
import { type SettingsApplicationInstallRequest } from '@/settings/applications/types/SettingsApplicationInstallRequest';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Tag } from 'twenty-ui/primitives/data-display';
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
  item: SettingsApplicationInstallRequest;
}) => {
  const { t } = useLingui();
  const { name, logoUrl, isVerified, isClaimingVerifiedClientName } =
    applicationRegistration;

  const verificationTooltip = isVerified
    ? t`Registered with Twenty as the official ${name}`
    : isClaimingVerifiedClientName
      ? t`This app calls itself ${name}, but Twenty could not confirm it is.`
      : t`This app chose its own name and logo. Check where it redirects.`;

  return (
    <StyledContainer>
      <ApplicationDisplay application={{ name, logoUrl }} />
      <Tooltip content={verificationTooltip}>
        <Tag
          color={
            isVerified
              ? 'green'
              : isClaimingVerifiedClientName
                ? 'orange'
                : 'gray'
          }
          truncate={false}
        >
          {isVerified ? t`Verified` : t`Unverified`}
        </Tag>
      </Tooltip>
    </StyledContainer>
  );
};
