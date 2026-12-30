import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isNonEmptyArray } from 'twenty-shared/utils';
import { SearchInput } from 'twenty-ui/components/input';
import { Section } from 'twenty-ui/components/layout';
import { IconChevronRight } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { useInstalledApplications } from '@/applications/hooks/useInstalledApplications';
import { SettingsItemTypeTag } from '@/settings/components/SettingsItemTypeTag';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { useEventTypes } from '@/event-types/hooks/useEventTypes';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { sortByAscString } from '~/utils/array/sortByAscString';

const EVENT_TYPE_TABLE_GRID_TEMPLATE_COLUMNS =
  'minmax(0, 1fr) 140px 100px 36px';

const StyledSearchInputContainer = styled.div`
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

export const SettingsEventTypesSection = () => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const [searchTerm, setSearchTerm] = useState('');
  const { eventTypes, isLoading } = useEventTypes();
  const installedApplications = useInstalledApplications();

  const normalizedSearchTerm = normalizeSearchText(searchTerm);

  const displayedEventTypes = eventTypes
    .filter(({ label, name, applicationId }) =>
      [
        label,
        name,
        installedApplications.find(({ id }) => id === applicationId)?.name ??
          '',
      ].some((text) =>
        normalizeSearchText(text).includes(normalizedSearchTerm),
      ),
    )
    .sort((first, second) => sortByAscString(first.label, second.label));

  return (
    <Section.Root>
      <Section.Header
        title={t`Event types`}
        description={t`What can happen in this workspace, from Twenty and from your apps`}
      />
      <div>
        <StyledSearchInputContainer>
          <SearchInput
            placeholder={t`Search for an event type...`}
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
        </StyledSearchInputContainer>
        {isLoading && !isNonEmptyArray(eventTypes) ? (
          <SettingsSectionSkeletonLoader />
        ) : (
          <Table>
            <TableRow
              gridTemplateColumns={EVENT_TYPE_TABLE_GRID_TEMPLATE_COLUMNS}
            >
              <TableHeader>{t`Name`}</TableHeader>
              <TableHeader>{t`App`}</TableHeader>
              <TableHeader align="right">{t`Properties`}</TableHeader>
              <TableHeader />
            </TableRow>
            <TableBody>
              {isNonEmptyArray(displayedEventTypes) ? (
                displayedEventTypes.map((eventType) => {
                  const Icon = getIcon(eventType.icon, 'IconTimelineEvent');

                  return (
                    <TableRow
                      key={eventType.id}
                      gridTemplateColumns={
                        EVENT_TYPE_TABLE_GRID_TEMPLATE_COLUMNS
                      }
                      to={getSettingsPath(SettingsPath.EventTypeDetail, {
                        eventUniversalIdentifier: eventType.universalIdentifier,
                      })}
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
                        <OverflowingTextWithTooltip text={eventType.label} />
                      </TableCell>
                      <TableCell>
                        <SettingsItemTypeTag item={eventType} />
                      </TableCell>
                      <TableCell align="right">
                        {Object.keys(eventType.schema?.properties ?? {}).length}
                      </TableCell>
                      <TableCell
                        align="center"
                        color={themeCssVariables.font.color.tertiary}
                      >
                        <IconChevronRight
                          size={theme.icon.size.md}
                          stroke={theme.icon.stroke.sm}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableCell color={themeCssVariables.font.color.tertiary}>
                  {t`No event types found`}
                </TableCell>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </Section.Root>
  );
};
