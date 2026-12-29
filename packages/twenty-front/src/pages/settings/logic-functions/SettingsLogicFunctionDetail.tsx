import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useLogicFunctionForm } from '@/logic-functions/hooks/useLogicFunctionForm';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsLogicFunctionLabelContainer } from '@/settings/logic-functions/components/SettingsLogicFunctionLabelContainer';
import { SettingsLogicFunctionSettingsTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionSettingsTab';
import { SettingsLogicFunctionTestTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionTestTab';
import { SettingsLogicFunctionTriggersTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionTriggersTab';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import {
  IconBolt,
  IconCode,
  IconPlayerPlay,
  IconSettings,
} from 'twenty-ui/icon';
import { useQuery } from '@apollo/client/react';
import { FindOneApplicationDocument } from '~/generated-metadata/graphql';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SettingsLogicFunctionCodeEditorTab } from '@/settings/logic-functions/components/tabs/SettingsLogicFunctionCodeEditorTab';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { useLingui } from '@lingui/react/macro';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { domainConfigurationState } from '@/domain-manager/states/domainConfigurationState';
import { getLogicFunctionServerRouteUrl } from '@/logic-functions/utils/getLogicFunctionServerRouteUrl';
import { isNonEmptyString } from '@sniptt/guards';

const LOGIC_FUNCTION_DETAIL_ID = 'logic-function-detail';

export const SettingsLogicFunctionDetail = () => {
  const { t } = useLingui();
  const { logicFunctionId = '', applicationId } = useParams();

  const location = useLocation();
  const navigate = useNavigate();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { serverUrl } = useAtomStateValue(domainConfigurationState);

  const { data, loading: applicationLoading } = useQuery(
    FindOneApplicationDocument,
    {
      variables: { id: applicationId ?? '' },
      skip: !isDefined(applicationId),
    },
  );

  const applicationName = data?.findOneApplication?.name;

  const applicationVariableKeys =
    data?.findOneApplication?.applicationVariables?.map(
      (variable) => variable.key,
    ) ?? [];

  const workspaceCustomApplicationId =
    currentWorkspace?.workspaceCustomApplication?.id;

  const isReadonly =
    isDefined(applicationId) && applicationId !== workspaceCustomApplicationId;

  const instanceId = `${LOGIC_FUNCTION_DETAIL_ID}-${logicFunctionId}`;

  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    instanceId,
  );

  const { formValues, logicFunction, loading, onChange } = useLogicFunctionForm(
    { logicFunctionId },
  );

  const { triggers, isLoading: triggersLoading } = useTriggersOfTarget({
    logicFunctionId,
  });

  const { executeLogicFunction, isExecuting } = useExecuteLogicFunction({
    logicFunctionId,
  });

  const applicationRegistrationId =
    data?.findOneApplication?.applicationRegistrationId;

  const logicFunctionUniversalIdentifier = logicFunction?.universalIdentifier;

  const serverRouteUrl =
    isDefined(logicFunction?.serverRouteTriggerSettings) &&
    isDefined(applicationRegistrationId) &&
    isDefined(logicFunctionUniversalIdentifier)
      ? getLogicFunctionServerRouteUrl({
          serverUrl: isNonEmptyString(serverUrl)
            ? serverUrl
            : REACT_APP_SERVER_BASE_URL,
          applicationRegistrationId,
          logicFunctionUniversalIdentifier,
        })
      : undefined;

  const canTestFunction = logicFunction?.canRunOnDemand ?? false;

  const handleTestFunction = async () => {
    navigate(
      { search: location.search, hash: '#test' },
      { state: location.state },
    );
    await executeLogicFunction();
  };

  const tabs = [
    {
      id: 'editor',
      title: t`Editor`,
      Icon: IconCode,
      disabled: isReadonly,
      hide: isReadonly,
    },
    { id: 'settings', title: t`Settings`, Icon: IconSettings },
    {
      id: 'test',
      title: t`Test`,
      Icon: IconPlayerPlay,
      disabled: !canTestFunction,
      hide: !canTestFunction,
    },
    { id: 'triggers', title: t`Triggers`, Icon: IconBolt },
  ];

  const isEditorTab = activeTabId === 'editor';
  const isTriggersTab = activeTabId === 'triggers';
  const isSettingsTab = activeTabId === 'settings';
  const isTestTab = activeTabId === 'test' && canTestFunction;

  const breadcrumbLinks = isDefined(applicationId)
    ? (() => {
        const applicationContentHref = getSettingsPath(
          SettingsPath.ApplicationDetail,
          { applicationId },
          undefined,
          'content',
        );
        return [
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t`Applications`,
            href: getSettingsPath(SettingsPath.Applications),
          },
          { children: applicationName ?? '', href: applicationContentHref },
          { children: t`Logic functions`, href: applicationContentHref },
          { children: logicFunction?.name ?? '' },
        ];
      })()
    : [
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t(SETTINGS_AI_PAGE.label),
          href: getSettingsPath(SettingsPath.AI),
        },
        { children: t`Logic functions` },
        { children: logicFunction?.name ?? '' },
      ];

  const files = [
    {
      path: 'index.ts',
      content: formValues.sourceHandlerCode,
      language: 'typescript',
    },
  ];

  if (loading || applicationLoading || triggersLoading) {
    return <SettingsSkeletonLoader />;
  }

  return (
    <SettingsPageLayout
      pageTitle={formValues.name}
      title={
        <SettingsLogicFunctionLabelContainer
          value={formValues.name}
          onChange={onChange('name')}
          readonly={isReadonly}
        />
      }
      links={breadcrumbLinks}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Function details`}
          tabs={tabs}
          componentInstanceId={instanceId}
        />
      }
    >
      <SettingsPageContainer>
        {isEditorTab && (
          <SettingsLogicFunctionCodeEditorTab
            files={files}
            handleExecute={handleTestFunction}
            onChange={onChange('sourceHandlerCode')}
            isTesting={isExecuting}
            applicationVariableKeys={applicationVariableKeys}
          />
        )}
        {isTriggersTab && (
          <SettingsLogicFunctionTriggersTab
            logicFunctionId={logicFunctionId}
            triggers={triggers}
            formValues={formValues}
            onChange={onChange}
            readonly={isReadonly}
            applicationName={applicationName}
            serverRouteUrl={serverRouteUrl}
          />
        )}
        {isSettingsTab && (
          <SettingsLogicFunctionSettingsTab
            formValues={formValues}
            onChange={onChange}
            readonly={isReadonly}
          />
        )}
        {isTestTab && (
          <SettingsLogicFunctionTestTab
            handleExecute={executeLogicFunction}
            logicFunctionId={logicFunctionId}
            formValues={formValues}
            triggers={triggers}
            isTesting={isExecuting}
          />
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
