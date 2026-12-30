import { useQuery } from '@apollo/client/react';
import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import {
  IconBrandTypescript,
  type IconComponent,
  IconLego,
  IconSettingsAutomation,
} from 'twenty-ui/icon';
import { Status } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { SettingsApplicationLoadErrorBanner } from '@/settings/applications/components/SettingsApplicationLoadErrorBanner';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { type EventType } from '@/settings/data-model/event-types/types/EventType';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import {
  type EventListener,
  FindEventListenersDocument,
} from '~/generated-metadata/graphql';

const EVENT_LISTENER_TABLE_GRID_TEMPLATE_COLUMNS = 'minmax(0, 1fr) 140px 100px';

type EventListenerDisplay = {
  Icon: IconComponent;
  typeLabel: MessageDescriptor;
  to?: string;
};

const getEventListenerDisplay = ({
  logicFunctionId,
  agentId,
  workflowId,
}: Pick<
  EventListener,
  'logicFunctionId' | 'agentId' | 'workflowId'
>): EventListenerDisplay => {
  if (isDefined(agentId)) {
    return {
      Icon: IconLego,
      typeLabel: msg`Agent`,
      to: getAppPath(AppPath.AgentShowPage, { agentId }),
    };
  }

  if (isDefined(logicFunctionId)) {
    return {
      Icon: IconBrandTypescript,
      typeLabel: msg`Function`,
      to: getAppPath(AppPath.LogicFunctionShowPage, { logicFunctionId }),
    };
  }

  return {
    Icon: IconSettingsAutomation,
    typeLabel: msg`Workflow`,
    to: isDefined(workflowId)
      ? getAppPath(AppPath.WorkflowCoreShowPage, { coreWorkflowId: workflowId })
      : undefined,
  };
};

type SettingsEventTypeListenersSectionProps = {
  eventType: Pick<EventType, 'universalIdentifier'>;
};

export const SettingsEventTypeListenersSection = ({
  eventType: { universalIdentifier },
}: SettingsEventTypeListenersSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { data, loading, error, refetch } = useQuery(
    FindEventListenersDocument,
    {
      variables: { eventUniversalIdentifier: universalIdentifier },
      fetchPolicy: 'cache-and-network',
    },
  );
  const eventListeners = data?.eventListeners;

  return (
    <Section.Root>
      <Section.Header
        title={t`Triggers`}
        description={t`The workflows, agents and functions this event starts`}
      />
      {isDefined(error) && !isDefined(eventListeners) ? (
        <SettingsApplicationLoadErrorBanner
          message={t`Triggers could not be loaded. Check your connection and try again.`}
          onRetry={() => refetch().catch(() => undefined)}
        />
      ) : loading && !isDefined(eventListeners) ? (
        <SettingsSectionSkeletonLoader />
      ) : (
        <Table>
          <TableRow
            gridTemplateColumns={EVENT_LISTENER_TABLE_GRID_TEMPLATE_COLUMNS}
          >
            <TableHeader>{t`Name`}</TableHeader>
            <TableHeader>{t`Type`}</TableHeader>
            <TableHeader>{t`Status`}</TableHeader>
          </TableRow>
          <TableBody>
            {isNonEmptyArray(eventListeners) ? (
              eventListeners.map((eventListener) => {
                const { Icon, typeLabel, to } =
                  getEventListenerDisplay(eventListener);

                return (
                  <TableRow
                    key={eventListener.triggerId}
                    gridTemplateColumns={
                      EVENT_LISTENER_TABLE_GRID_TEMPLATE_COLUMNS
                    }
                    to={to}
                  >
                    <TableCell
                      color={themeCssVariables.font.color.primary}
                      gap={themeCssVariables.spacing[2]}
                      minWidth="0"
                    >
                      <Icon
                        size={theme.icon.size.md}
                        stroke={theme.icon.stroke.sm}
                      />
                      <OverflowingTextWithTooltip
                        text={
                          isNonEmptyString(eventListener.name)
                            ? eventListener.name
                            : t`Untitled`
                        }
                      />
                    </TableCell>
                    <TableCell>{t(typeLabel)}</TableCell>
                    <TableCell>
                      <Status color={eventListener.isActive ? 'green' : 'gray'}>
                        {eventListener.isActive ? t`Active` : t`Inactive`}
                      </Status>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableCell color={themeCssVariables.font.color.tertiary}>
                {t`Nothing listens to this event yet`}
              </TableCell>
            )}
          </TableBody>
        </Table>
      )}
    </Section.Root>
  );
};
