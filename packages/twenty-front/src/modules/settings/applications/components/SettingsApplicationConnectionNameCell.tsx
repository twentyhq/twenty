import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationConnectionName } from '@/settings/applications/components/SettingsApplicationConnectionName';
import { SettingsApplicationConnectionProviderLogo } from '@/settings/applications/components/SettingsApplicationConnectionProviderLogo';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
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
  const { name, handle } = connection;
  const hasDistinctName = isNonEmptyString(name) && name !== handle;

  return (
    <StyledContainer>
      <SettingsApplicationConnectionProviderLogo
        connectionProvider={connectionProvider}
      />
      <OverflowingTextWithTooltip
        text={<SettingsApplicationConnectionName connection={connection} />}
        tooltipContent={hasDistinctName ? `${name} ${handle}` : handle}
      />
    </StyledContainer>
  );
};
