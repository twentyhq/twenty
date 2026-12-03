import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationConnectionName } from '@/settings/applications/components/SettingsApplicationConnectionName';
import { SettingsApplicationConnectionProviderLogo } from '@/settings/applications/components/SettingsApplicationConnectionProviderLogo';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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
}: SettingsApplicationConnectionNameCellProps) => (
  <StyledContainer>
    <SettingsApplicationConnectionProviderLogo
      connectionProvider={connectionProvider}
    />
    <StyledName>
      <SettingsApplicationConnectionName connection={connection} />
    </StyledName>
  </StyledContainer>
);
