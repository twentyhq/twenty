import { getApplicationConnectionDistinctName } from '@/settings/applications/utils/getApplicationConnectionDistinctName';
import { styled } from '@linaria/react';
import { isNull } from '@sniptt/guards';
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
  const name = getApplicationConnectionDistinctName(connection);

  if (isNull(name)) {
    return connection.handle;
  }

  return (
    <>
      {name}
      <StyledHandle>{connection.handle}</StyledHandle>
    </>
  );
};
