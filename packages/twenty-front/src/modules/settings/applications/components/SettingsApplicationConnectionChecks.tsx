import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsApplicationConnectionCheckBanner } from '@/settings/applications/components/SettingsApplicationConnectionCheckBanner';
import { SettingsApplicationConnectionChecksEffect } from '@/settings/applications/components/SettingsApplicationConnectionChecksEffect';
import { styled } from '@linaria/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledBanners = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};

  &:empty {
    display: none;
  }
`;

type SettingsApplicationConnectionChecksProps = {
  applicationId: string;
  connections: Pick<ConnectedAccount, 'id' | 'authFailedAt' | 'archivedAt'>[];
  hasConnectionCheck: boolean;
};

export const SettingsApplicationConnectionChecks = ({
  applicationId,
  connections,
  hasConnectionCheck,
}: SettingsApplicationConnectionChecksProps) => {
  if (!hasConnectionCheck) {
    return null;
  }

  const checkableConnections = connections.filter(
    (connection) =>
      !isDefined(connection.authFailedAt) && !isDefined(connection.archivedAt),
  );

  if (!isNonEmptyArray(checkableConnections)) {
    return null;
  }

  return (
    <>
      <SettingsApplicationConnectionChecksEffect
        applicationId={applicationId}
      />
      <StyledBanners>
        {checkableConnections.map((connection) => (
          <SettingsApplicationConnectionCheckBanner
            key={connection.id}
            applicationId={applicationId}
            connectedAccountId={connection.id}
          />
        ))}
      </StyledBanners>
    </>
  );
};
