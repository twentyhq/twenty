import { RecordTargetsInlineCell } from '@/object-record/record-field/ui/components/RecordTargetsInlineCell';
import { useObjectMorphJunctionConfig } from '@/object-record/record-field/ui/hooks/useObjectMorphJunctionConfig';
import { useTargetRecord } from '@/ui/layout/contexts/useTargetRecord';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { SidePanelProvider } from '@/ui/layout/side-panel/contexts/SidePanelContext';
import { styled } from '@linaria/react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[10]};
  padding: 0 ${themeCssVariables.spacing[6]};
  width: 100%;
`;

export const WidgetRelationsHeader = () => {
  const targetRecord = useTargetRecord();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  const junctionConfig = useObjectMorphJunctionConfig({
    objectNameSingular: targetRecord.targetObjectNameSingular,
  });

  if (!isDefined(junctionConfig)) {
    return null;
  }

  return (
    <SidePanelProvider value={{ isInSidePanel }}>
      <StyledContainer>
        <RecordTargetsInlineCell
          objectNameSingular={targetRecord.targetObjectNameSingular}
          recordId={targetRecord.id}
          instanceIdPrefix={`widget-relations-header${isInSidePanel ? '-side-panel' : ''}`}
          showLabel
        />
      </StyledContainer>
    </SidePanelProvider>
  );
};
