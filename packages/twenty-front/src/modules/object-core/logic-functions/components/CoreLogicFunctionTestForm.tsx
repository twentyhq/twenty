import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type KeyboardEvent } from 'react';
import { Key } from 'ts-key-enum';
import { IconPlayerPlay } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { SettingsLogicFunctionTestFields } from '@/settings/logic-functions/components/SettingsLogicFunctionTestFields';
import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { SidePanelFooter } from '@/ui/layout/side-panel/components/SidePanelFooter';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { type FindOneLogicFunctionQuery } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const StyledContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[4]};
`;

type CoreLogicFunctionTestFormProps = {
  logicFunction: FindOneLogicFunctionQuery['findOneLogicFunction'];
};

export const CoreLogicFunctionTestForm = ({
  logicFunction,
}: CoreLogicFunctionTestFormProps) => {
  const { t } = useLingui();
  const { executeLogicFunction, isExecuting } = useExecuteLogicFunction({
    logicFunctionId: logicFunction.id,
  });

  const handleTest = () => {
    void executeLogicFunction();
  };

  // the code editor inserts a line on this shortcut and stops its propagation
  const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== Key.Enter || !(event.metaKey || event.ctrlKey)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    handleTest();
  };

  useHotkeysOnFocusedElement({
    keys: [`${Key.Meta}+${Key.Enter}`, `${Key.Control}+${Key.Enter}`],
    focusId: SIDE_PANEL_FOCUS_ID,
    callback: handleTest,
    dependencies: [handleTest],
  });

  return (
    <StyledContainer onKeyDownCapture={handleKeyDownCapture}>
      <StyledContent>
        <SettingsLogicFunctionTestFields
          logicFunctionId={logicFunction.id}
          toolTriggerSettings={logicFunction.toolTriggerSettings}
          isTesting={isExecuting}
        />
      </StyledContent>
      <SidePanelFooter
        actions={[
          <Button
            key="test-function"
            startIcon={<IconPlayerPlay />}
            size="sm"
            shortcut={['Mod', 'Enter']}
            disabled={isExecuting}
            onClick={handleTest}
            variant="solid"
            color="accent"
          >{t`Run test`}</Button>,
        ]}
      />
    </StyledContainer>
  );
};
