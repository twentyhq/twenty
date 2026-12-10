import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { AppChip } from '@/applications/components/AppChip';
import { SettingsConnectedAccountIcon } from '@/settings/accounts/components/SettingsConnectedAccountIcon';
import { isGeneratedConnectedAccountName } from '@/settings/accounts/utils/isGeneratedConnectedAccountName';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useFindApplicationConnectionProviders } from '~/pages/settings/applications/hooks/useFindApplicationConnectionProviders';

const StyledContainer = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[2]};
  max-width: 100%;
  min-width: 0;
  vertical-align: bottom;

  > :first-child {
    flex-shrink: 0;
  }
`;

const StyledHandle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

type SettingsConnectedAccountNameProps = {
  connectedAccount: Pick<ConnectedAccount, 'handle'> &
    Partial<
      Pick<
        ConnectedAccount,
        | 'name'
        | 'provider'
        | 'connectionParameters'
        | 'applicationId'
        | 'connectionProviderId'
      >
    >;
};

export const SettingsConnectedAccountName = ({
  connectedAccount,
}: SettingsConnectedAccountNameProps) => {
  const theme = useTheme();
  const { name, handle, applicationId, connectionProviderId } =
    connectedAccount;
  const isAppConnection = isDefined(connectionProviderId);

  const { connectionProviders } = useFindApplicationConnectionProviders(
    isAppConnection ? (applicationId ?? undefined) : undefined,
  );
  const connectionProvider = connectionProviders.find(
    ({ id }) => id === connectionProviderId,
  );

  const BuiltInAccountIcon = SettingsConnectedAccountIcon({
    account: connectedAccount,
  });
  const hasDistinctName =
    isNonEmptyString(name) &&
    name !== handle &&
    !(
      isDefined(connectionProvider) &&
      isGeneratedConnectedAccountName({
        name,
        connectionProviderDisplayName: connectionProvider.displayName,
      })
    );

  return (
    <StyledContainer>
      {isAppConnection ? (
        <AppChip
          applicationId={applicationId}
          logoUrl={connectionProvider?.logoUrl}
          size="md"
          chipOnly
        />
      ) : (
        <BuiltInAccountIcon
          size={theme.icon.size.md}
          stroke={theme.icon.stroke.sm}
        />
      )}
      {hasDistinctName ? (
        <OverflowingTextWithTooltip
          text={
            <>
              {name} <StyledHandle>{handle}</StyledHandle>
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
