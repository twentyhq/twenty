import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { AppChip } from '@/applications/components/AppChip';
import { SettingsConnectedAccountIcon } from '@/settings/accounts/components/SettingsConnectedAccountIcon';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledContainer = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[2]};
  max-width: 100%;
  min-width: 0;
  vertical-align: bottom;
`;

const StyledLogo = styled.span`
  display: flex;
  flex-shrink: 0;
`;

const StyledHandle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  margin-left: ${themeCssVariables.spacing[1]};
`;

type SettingsConnectedAccountNameProps = {
  connectedAccount: Pick<
    ConnectedAccount,
    'name' | 'handle' | 'provider' | 'applicationId'
  > &
    Partial<Pick<ConnectedAccount, 'connectionParameters'>>;
  connectionProviderLogoUrl?: string | null;
};

export const SettingsConnectedAccountName = ({
  connectedAccount,
  connectionProviderLogoUrl,
}: SettingsConnectedAccountNameProps) => {
  const theme = useTheme();
  const { name, handle } = connectedAccount;
  const hasDistinctName = isNonEmptyString(name) && name !== handle;
  const BuiltInAccountIcon = SettingsConnectedAccountIcon({
    account: connectedAccount,
  });

  return (
    <StyledContainer>
      <StyledLogo>
        {connectedAccount.provider === ConnectedAccountProvider.APP ? (
          <AppChip
            applicationId={connectedAccount.applicationId}
            logoUrl={connectionProviderLogoUrl}
            size="md"
            chipOnly
          />
        ) : (
          <BuiltInAccountIcon
            size={theme.icon.size.md}
            stroke={theme.icon.stroke.sm}
          />
        )}
      </StyledLogo>
      {hasDistinctName ? (
        <OverflowingTextWithTooltip
          text={
            <>
              {name}
              <StyledHandle>{handle}</StyledHandle>
            </>
          }
          tooltipContent={`${name} ${handle}`}
        />
      ) : (
        <OverflowingTextWithTooltip text={handle} />
      )}
    </StyledContainer>
  );
};
