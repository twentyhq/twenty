import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';
import { getCoreLogicFunctionTriggerLabels } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTriggerLabels';

const StyledContainer = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  min-width: 0;
  overflow: hidden;
`;

type CoreLogicFunctionTriggersCellProps = {
  logicFunction: CoreLogicFunctionTableRow;
};

export const CoreLogicFunctionTriggersCell = ({
  logicFunction,
}: CoreLogicFunctionTriggersCellProps) => {
  const { i18n } = useLingui();

  return (
    <StyledContainer>
      <OverflowingTextWithTooltip
        text={getCoreLogicFunctionTriggerLabels(logicFunction)
          .map((label) => i18n._(label))
          .join(', ')}
      />
    </StyledContainer>
  );
};
