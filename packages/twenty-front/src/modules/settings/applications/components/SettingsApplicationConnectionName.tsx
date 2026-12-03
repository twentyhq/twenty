import { getApplicationConnectionName } from '@/settings/applications/utils/getApplicationConnectionName';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledHandle = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  margin-left: ${themeCssVariables.spacing[1]};
`;

type SettingsApplicationConnectionNameProps = {
  connection: { name?: string | null; handle: string };
};

export const SettingsApplicationConnectionName = ({
  connection,
}: SettingsApplicationConnectionNameProps) => {
  const name = getApplicationConnectionName(connection);

  if (name === connection.handle) {
    return name;
  }

  return (
    <>
      {name}
      <StyledHandle>{connection.handle}</StyledHandle>
    </>
  );
};
