import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { SETTINGS_COVER_HEIGHT } from '@/settings/constants/SettingsCoverHeight';
import { SettingsPreviewCoverContext } from '@/settings/contexts/SettingsPreviewCoverContext';
import WorkspaceCoverHalftone from '@/settings/workspace/assets/workspace-cover-halftone.svg';
import { WORKSPACE_COVER_HALFTONE_TOP_OFFSET } from '@/settings/workspace/constants/WorkspaceCoverHalftoneTopOffset';

const StyledFrame = styled.div<{ isHeightFixed: boolean }>`
  --dock-bottom-border-width: 0;
  --dock-bottom-radius: 0;
  background: ${themeCssVariables.background.secondary};
  box-sizing: border-box;
  display: flex;
  height: ${({ isHeightFixed }) =>
    isHeightFixed ? `${SETTINGS_COVER_HEIGHT}px` : 'auto'};
  min-height: ${SETTINGS_COVER_HEIGHT}px;
  overflow: hidden;
  padding-inline: ${themeCssVariables.spacing[6]};
  padding-top: ${themeCssVariables.spacing[6]};
  position: relative;
`;

const StyledHalftone = styled.div`
  aspect-ratio: 692 / 448;
  background: ${themeCssVariables.background.tertiary};
  inset-inline: 0;
  mask-size: 100% 100%;
  position: absolute;
  top: 0;
  translate: 0 ${WORKSPACE_COVER_HALFTONE_TOP_OFFSET};
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  position: relative;

  & > * {
    flex: 1;
  }
`;

type SettingsPreviewCoverProps = {
  children: ReactNode;
  isHeightFixed?: boolean;
};

export const SettingsPreviewCover = ({
  children,
  isHeightFixed = true,
}: SettingsPreviewCoverProps) => (
  <StyledFrame isHeightFixed={isHeightFixed}>
    <StyledHalftone style={{ maskImage: `url(${WorkspaceCoverHalftone})` }} />
    <StyledContent>
      <SettingsPreviewCoverContext.Provider value={true}>
        {children}
      </SettingsPreviewCoverContext.Provider>
    </StyledContent>
  </StyledFrame>
);
