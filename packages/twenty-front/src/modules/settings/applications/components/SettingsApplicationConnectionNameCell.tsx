import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationConnectionName } from '@/settings/applications/components/SettingsApplicationConnectionName';
import { SettingsApplicationConnectionProviderLogo } from '@/settings/applications/components/SettingsApplicationConnectionProviderLogo';
import { getApplicationConnectionDistinctName } from '@/settings/applications/utils/getApplicationConnectionDistinctName';
import { styled } from '@linaria/react';
import { isNull } from '@sniptt/guards';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

type SettingsApplicationConnectionNameCellProps = {
  connection: { name?: string | null; handle: string };
  connectionProvider: Pick<
    ApplicationWithPreferences['connectionProviders'][number],
    'displayName' | 'logoUrl'
  >;
};

export const SettingsApplicationConnectionNameCell = ({
  connection,
  connectionProvider,
}: SettingsApplicationConnectionNameCellProps) => {
  const name = getApplicationConnectionDistinctName(connection);

  return (
    <StyledContainer>
      <SettingsApplicationConnectionProviderLogo
        connectionProvider={connectionProvider}
      />
      <OverflowingTextWithTooltip
        text={<SettingsApplicationConnectionName connection={connection} />}
        tooltipContent={
          isNull(name) ? connection.handle : `${name} ${connection.handle}`
        }
      />
    </StyledContainer>
  );
};
