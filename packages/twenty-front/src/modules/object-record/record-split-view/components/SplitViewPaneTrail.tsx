import { Trans, useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { Fragment, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronLeft } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

import { SplitViewTrailCrumbLabel } from '@/object-record/record-split-view/components/SplitViewTrailCrumbLabel';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';

const StyledTrail = styled.nav`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 1;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  overflow: hidden;
`;

const StyledCrumb = styled.button`
  align-items: center;
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  padding: 0;
  white-space: nowrap;

  &:hover {
    color: ${themeCssVariables.font.color.secondary};
  }
`;

export const SplitViewPaneTrail = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const isMobile = useIsMobile();
  const splitViewPane = useContext(SplitViewPaneContext);

  const previousTrailPath = splitViewPane?.trailPaths.at(-1);

  if (!isDefined(splitViewPane) || !isDefined(previousTrailPath)) {
    return null;
  }

  if (isMobile) {
    return (
      <StyledTrail aria-label={t`Breadcrumb`}>
        <StyledCrumb
          type="button"
          onClick={() =>
            splitViewPane.openTrailPage(splitViewPane.trailPaths.length - 1)
          }
        >
          <IconChevronLeft size={theme.icon.size.md} aria-hidden />
          <Trans>
            Back to <SplitViewTrailCrumbLabel path={previousTrailPath} />
          </Trans>
        </StyledCrumb>
      </StyledTrail>
    );
  }

  return (
    <StyledTrail aria-label={t`Breadcrumb`}>
      {splitViewPane.trailPaths.map((trailPath, trailIndex) => (
        <Fragment key={`${trailIndex}-${trailPath}`}>
          <StyledCrumb
            type="button"
            onClick={() => splitViewPane.openTrailPage(trailIndex)}
          >
            <SplitViewTrailCrumbLabel path={trailPath} />
          </StyledCrumb>
          <span>/</span>
        </Fragment>
      ))}
    </StyledTrail>
  );
};
