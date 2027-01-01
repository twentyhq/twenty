import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import {
  IconBrandTypescript,
  IconLego,
  IconSettingsAutomation,
} from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { type EventType } from '@/settings/data-model/event-types/types/EventType';
import { SectionList } from '@/ui/layout/section-list/components/SectionList';
import {
  FindTriggersOfEventDocument,
  type FindTriggersOfEventQuery,
} from '~/generated-metadata/graphql';

type SettingsEventTypeTriggersSectionProps = {
  eventType: Pick<EventType, 'universalIdentifier'>;
};

export const SettingsEventTypeTriggersSection = ({
  eventType,
}: SettingsEventTypeTriggersSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const navigate = useNavigate();
  const { data, error, refetch } = useQuery(FindTriggersOfEventDocument, {
    variables: { eventUniversalIdentifier: eventType.universalIdentifier },
    fetchPolicy: 'cache-and-network',
  });

  const getTarget = ({
    logicFunctionId,
    agentId,
    workflowId,
  }: Pick<
    FindTriggersOfEventQuery['triggersOfEvent'][number],
    'logicFunctionId' | 'agentId' | 'workflowId'
  >) => {
    if (isDefined(agentId)) {
      return {
        Icon: IconLego,
        typeLabel: t`Agent`,
        path: getAppPath(AppPath.AgentShowPage, { agentId }),
      };
    }

    if (isDefined(logicFunctionId)) {
      return {
        Icon: IconBrandTypescript,
        typeLabel: t`Function`,
        path: getAppPath(AppPath.LogicFunctionShowPage, { logicFunctionId }),
      };
    }

    return {
      Icon: IconSettingsAutomation,
      typeLabel: t`Workflow`,
      path: getAppPath(AppPath.WorkflowCoreShowPage, {
        coreWorkflowId: workflowId ?? '',
      }),
    };
  };

  const items = data?.triggersOfEvent.map((trigger) => {
    const { Icon, typeLabel, path } = getTarget(trigger);
    const label = isNonEmptyString(trigger.targetName)
      ? trigger.targetName
      : t`Untitled`;

    return {
      id: trigger.id,
      label,
      description: trigger.isActive ? typeLabel : t`${typeLabel}, paused`,
      icon: <Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />,
      view: { label: t`View ${label}`, onClick: () => navigate(path) },
    };
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Triggers`}
        description={t`The workflows, agents and functions this event starts`}
      />
      {isDefined(items) ? (
        <SectionList
          items={items}
          emptyMessage={t`Nothing starts on this event yet`}
        />
      ) : isDefined(error) ? (
        <SettingsApplicationLoadErrorBanner
          message={t`Triggers could not be loaded. Check your connection and try again.`}
          onRetry={() => refetch().catch(() => undefined)}
        />
      ) : (
        <SettingsSectionSkeletonLoader />
      )}
    </Section.Root>
  );
};
