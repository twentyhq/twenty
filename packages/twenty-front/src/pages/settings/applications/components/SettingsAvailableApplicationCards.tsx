import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { type MarketplaceAppFieldsFragment } from '~/generated-metadata/graphql';
import { SettingsAvailableApplicationCard } from '~/pages/settings/applications/components/SettingsAvailableApplicationCard';

const StyledCardsGrid = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: repeat(2, minmax(0, 1fr));

  @media (max-width: 800px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

type SettingsAvailableApplicationCardsProps = {
  applications: MarketplaceAppFieldsFragment[];
};

export const SettingsAvailableApplicationCards = ({
  applications,
}: SettingsAvailableApplicationCardsProps) => (
  <StyledCardsGrid>
    {applications.map((application) => (
      <SettingsAvailableApplicationCard
        key={application.id}
        application={application}
      />
    ))}
  </StyledCardsGrid>
);
