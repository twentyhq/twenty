import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { Badge } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { useGetRecordIndexTotalCount } from '@/views/hooks/internal/useGetRecordIndexTotalCount';
import { type ViewCountFilters } from '@/views/types/ViewCountFilters';

const StyledLabel = styled.span`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

type ViewPickerOptionLabelWithCountProps = {
  view: ViewCountFilters & { name: string };
};

export const ViewPickerOptionLabelWithCount = ({
  view,
}: ViewPickerOptionLabelWithCountProps) => {
  const { totalCount } = useGetRecordIndexTotalCount(view);
  const { formatNumber } = useNumberFormat();

  return (
    <StyledLabel>
      <OverflowingTextWithTooltip text={view.name} />
      {isDefined(totalCount) && <Badge>{formatNumber(totalCount)}</Badge>}
    </StyledLabel>
  );
};
