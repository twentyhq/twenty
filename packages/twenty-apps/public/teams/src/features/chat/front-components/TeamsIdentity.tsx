import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { Avatar } from 'twenty-ui/primitives/data-display';
import {
  OverflowingTextWithTooltip,
  Text,
} from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledIdentity = styled.div`
  align-items: center;
  display: flex;
  gap: ${() => themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledDetails = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

type TeamsIdentityProps = {
  name: string;
  email?: string;
  colorSeed: string;
};

export const TeamsIdentity = ({
  name,
  email,
  colorSeed,
}: TeamsIdentityProps) => (
  <StyledIdentity>
    <Avatar name={name} colorSeed={colorSeed} shape="circle" size="md" />
    <StyledDetails>
      <Text size="sm" color="primary">
        <OverflowingTextWithTooltip text={name} />
      </Text>
      {isNonEmptyString(email) && (
        <Text size="xs" color="tertiary" truncate title={email}>
          {email}
        </Text>
      )}
    </StyledDetails>
  </StyledIdentity>
);
