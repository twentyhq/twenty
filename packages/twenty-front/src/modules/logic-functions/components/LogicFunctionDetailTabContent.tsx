import { LogicFunctionCodeEditorTab } from '@/logic-functions/components/tabs/LogicFunctionCodeEditorTab';
import { LogicFunctionSettingsTab } from '@/logic-functions/components/tabs/LogicFunctionSettingsTab';
import { LogicFunctionTriggersTab } from '@/logic-functions/components/tabs/LogicFunctionTriggersTab';
import { type useLogicFunctionDetail } from '@/logic-functions/hooks/useLogicFunctionDetail';

type LogicFunctionDetailTabContentProps = {
  logicFunctionId: string;
  logicFunctionDetail: ReturnType<typeof useLogicFunctionDetail>;
};

export const LogicFunctionDetailTabContent = ({
  logicFunctionId,
  logicFunctionDetail: {
    applicationName,
    applicationVariableKeys,
    formValues,
    triggers,
    onChange,
    isReadonly,
    hasServerRouteTrigger,
    serverRouteUrl,
    activeTabId,
  },
}: LogicFunctionDetailTabContentProps) => {
  switch (activeTabId) {
    case 'editor':
      return (
        <LogicFunctionCodeEditorTab
          files={[
            {
              path: 'index.ts',
              content: formValues.sourceHandlerCode,
              language: 'typescript',
            },
          ]}
          onChange={onChange('sourceHandlerCode')}
          applicationVariableKeys={applicationVariableKeys}
        />
      );
    case 'triggers':
      return (
        <LogicFunctionTriggersTab
          logicFunctionId={logicFunctionId}
          triggers={triggers}
          formValues={formValues}
          onChange={onChange}
          readonly={isReadonly}
          applicationName={applicationName}
          hasServerRouteTrigger={hasServerRouteTrigger}
          serverRouteUrl={serverRouteUrl}
        />
      );
    case 'settings':
      return (
        <LogicFunctionSettingsTab
          formValues={formValues}
          onChange={onChange}
          readonly={isReadonly}
        />
      );
    default:
      return null;
  }
};
