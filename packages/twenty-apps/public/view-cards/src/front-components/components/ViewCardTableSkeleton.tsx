import styled from '@emotion/styled';
import { useTranslate } from 'twenty-sdk/front-component';
import { Skeleton } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { VIEW_CARD_SKELETON_ROW_WIDTHS } from 'src/front-components/constants/view-card-skeleton-row-widths';

const StyledSkeletonRows = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledSkeletonRow = styled.div`
  align-items: center;
  border-bottom: 1px solid ${() => themeCssVariables.border.color.light};
  display: flex;
  height: ${() => themeCssVariables.spacing[8]};
  padding: 0 ${() => themeCssVariables.spacing[2]};

  &:last-of-type {
    border-bottom: none;
  }
`;

export const ViewCardTableSkeleton = () => {
  const { t } = useTranslate();

  return (
    <StyledSkeletonRows aria-busy aria-label={t('Loading records')}>
      {VIEW_CARD_SKELETON_ROW_WIDTHS.map((width) => (
        <StyledSkeletonRow key={width}>
          <Skeleton width={width} height={themeCssVariables.spacing[4]} />
        </StyledSkeletonRow>
      ))}
    </StyledSkeletonRows>
  );
};
