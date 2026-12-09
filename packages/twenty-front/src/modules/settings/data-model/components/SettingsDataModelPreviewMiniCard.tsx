import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPreviewGroup = styled.div`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

type SettingsDataModelPreviewMiniCardProps = {
  children: ReactNode;
};

export const SettingsDataModelPreviewMiniCard = ({
  children,
}: SettingsDataModelPreviewMiniCardProps) => (
  <StyledPreviewGroup>{children}</StyledPreviewGroup>
);
