import { InputLabel } from '@/ui/input/components/internal/InputLabel/InputLabel';
import { getDeclaredOutputPreview } from '@/workflow/workflow-steps/workflow-actions/logic-function-action/utils/getDeclaredOutputPreview';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type BaseOutputSchemaV2 } from 'twenty-shared/workflow';
import { JsonTree } from 'twenty-ui/components/data-display';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

const StyledJsonTreeContainer = styled.div`
  overflow-x: auto;
`;

type WorkflowLogicFunctionDeclaredOutputProps = {
  declaredOutputSchema: BaseOutputSchemaV2;
};

export const WorkflowLogicFunctionDeclaredOutput = ({
  declaredOutputSchema,
}: WorkflowLogicFunctionDeclaredOutputProps) => {
  const { t } = useLingui();
  const { copyToClipboard } = useCopyToClipboard();

  return (
    <div>
      <InputLabel>{t`Expected Output Body`}</InputLabel>
      <StyledJsonTreeContainer>
        <JsonTree
          value={getDeclaredOutputPreview(declaredOutputSchema)}
          emptyArrayLabel={t`Empty Array`}
          emptyObjectLabel={t`Empty Object`}
          emptyStringLabel={t`[empty string]`}
          arrowButtonCollapsedLabel={t`Expand`}
          arrowButtonExpandedLabel={t`Collapse`}
          onNodeValueClick={copyToClipboard}
        />
      </StyledJsonTreeContainer>
    </div>
  );
};
