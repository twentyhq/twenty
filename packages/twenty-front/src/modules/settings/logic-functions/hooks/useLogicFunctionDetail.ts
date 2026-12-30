import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useLocation, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import {
  IconBolt,
  IconCode,
  IconPlayerPlay,
  IconSettings,
} from 'twenty-ui/icon';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { domainConfigurationState } from '@/domain-manager/states/domainConfigurationState';
import { useExecuteLogicFunction } from '@/logic-functions/hooks/useExecuteLogicFunction';
import { useLogicFunctionForm } from '@/logic-functions/hooks/useLogicFunctionForm';
import { getLogicFunctionServerRouteUrl } from '@/logic-functions/utils/getLogicFunctionServerRouteUrl';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';
import { useTabListActiveTabId } from '@/ui/layout/tab-list/hooks/useTabListActiveTabId';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import {
  FindOneApplicationDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

export const useLogicFunctionDetail = ({
  logicFunctionId,
  applicationId,
  tabListComponentInstanceId,
  hasTestTab = true,
}: {
  logicFunctionId: string;
  applicationId: string | null | undefined;
  tabListComponentInstanceId: string;
  hasTestTab?: boolean;
}) => {
  const { t } = useLingui();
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
  const application = data?.findOneApplication;
  // Reading the whole application takes the Applications permission; members
  // who only have function permissions still get its name.
  const applicationName =
    application?.name ??
    currentWorkspace?.installedApplications.find(
      ({ id }) => id === applicationId,
    )?.name;

  const canUpdate = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_UPDATE,
  );
  const isReadonly =
    !canUpdate ||
    (isDefined(applicationId) &&
      applicationId !== currentWorkspace?.workspaceCustomApplication?.id);

  const {
    formValues,
    logicFunction,
    loading: logicFunctionLoading,
    onChange,
  } = useLogicFunctionForm({ logicFunctionId });

  const { triggers, isLoading: triggersLoading } = useTriggersOfTarget({
    logicFunctionId,
  });

  const { executeLogicFunction, isExecuting } = useExecuteLogicFunction({
    logicFunctionId,
  });

  const hasServerRouteTrigger = isDefined(
    logicFunction?.serverRouteTriggerSettings,
  );
  const serverRouteUrl =
    isDefined(logicFunction) &&
    hasServerRouteTrigger &&
    isDefined(application?.applicationRegistrationId) &&
    isDefined(logicFunction.universalIdentifier)
      ? getLogicFunctionServerRouteUrl({
          serverUrl: isNonEmptyString(serverUrl)
            ? serverUrl
            : REACT_APP_SERVER_BASE_URL,
          applicationRegistrationId: application.applicationRegistrationId,
          logicFunctionUniversalIdentifier: logicFunction.universalIdentifier,
        })
      : undefined;

  const canTestFunction = logicFunction?.canRunOnDemand ?? false;

  const openTestTabAndExecute = async () => {
    navigate(
      { search: location.search, hash: '#test' },
      { state: location.state },
    );
    await executeLogicFunction();
  };

  const tabs: SingleTabProps[] = [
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
      disabled: !canTestFunction || !hasTestTab,
      hide: !canTestFunction || !hasTestTab,
    },
    { id: 'triggers', title: t`Triggers`, Icon: IconBolt },
  ];

  const activeTabId = useTabListActiveTabId({
    componentInstanceId: tabListComponentInstanceId,
    visibleTabIds: tabs.filter(({ hide }) => hide !== true).map(({ id }) => id),
  });

  return {
    applicationName,
    applicationVariableKeys:
      application?.applicationVariables?.map(({ key }) => key) ?? [],
    formValues,
    logicFunction,
    triggers,
    onChange,
    loading: logicFunctionLoading || applicationLoading || triggersLoading,
    isReadonly,
    hasServerRouteTrigger,
    serverRouteUrl,
    executeLogicFunction,
    hasTestTab,
    openTestTabAndExecute,
    isExecuting,
    tabs,
    activeTabId,
  };
};
