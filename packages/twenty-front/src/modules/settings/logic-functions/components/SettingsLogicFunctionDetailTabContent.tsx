import { SettingsLogicFunctionCodeEditorTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionCodeEditorTab';
import { SettingsLogicFunctionSettingsTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionSettingsTab';
import { SettingsLogicFunctionTestTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionTestTab';
import { SettingsLogicFunctionTriggersTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionTriggersTab';
import { type useLogicFunctionDetail } from '@/settings/logic-functions/hooks/useLogicFunctionDetail';

type SettingsLogicFunctionDetailTabContentProps = {
  logicFunctionId: string;
  logicFunctionDetail: ReturnType<typeof useLogicFunctionDetail>;
};

export const SettingsLogicFunctionDetailTabContent = ({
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
    executeLogicFunction,
    hasTestTab,
    openTestTabAndExecute,
    isExecuting,
    activeTabId,
  },
}: SettingsLogicFunctionDetailTabContentProps) => {
  switch (activeTabId) {
    case 'editor':
      return (
        <SettingsLogicFunctionCodeEditorTab
          files={[
            {
              path: 'index.ts',
              content: formValues.sourceHandlerCode,
              language: 'typescript',
            },
          ]}
          handleExecute={hasTestTab ? openTestTabAndExecute : undefined}
          onChange={onChange('sourceHandlerCode')}
          isTesting={isExecuting}
          applicationVariableKeys={applicationVariableKeys}
        />
      );
    case 'triggers':
      return (
        <SettingsLogicFunctionTriggersTab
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
        <SettingsLogicFunctionSettingsTab
          formValues={formValues}
          onChange={onChange}
          readonly={isReadonly}
        />
      );
    case 'test':
      return (
        <SettingsLogicFunctionTestTab
          handleExecute={executeLogicFunction}
          logicFunctionId={logicFunctionId}
          formValues={formValues}
          isTesting={isExecuting}
        />
      );
    default:
      return null;
  }
};
