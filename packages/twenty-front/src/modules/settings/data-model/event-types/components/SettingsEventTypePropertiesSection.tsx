import { useLingui } from '@lingui/react/macro';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { type EventType } from '@/settings/data-model/event-types/types/EventType';
import { getEventPropertyFieldType } from '@/settings/data-model/event-types/utils/getEventPropertyFieldType';
import { SettingsObjectFieldDataType } from '@/settings/data-model/object-details/components/SettingsObjectFieldDataType';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';

const EVENT_PROPERTY_TABLE_GRID_TEMPLATE_COLUMNS =
  'minmax(0, 1fr) minmax(0, 1fr) 140px 80px';

type SettingsEventTypePropertiesSectionProps = {
  eventType: Pick<EventType, 'description' | 'schema'>;
};

export const SettingsEventTypePropertiesSection = ({
  eventType: { description, schema },
}: SettingsEventTypePropertiesSectionProps) => {
  const { t } = useLingui();
  const properties = Object.entries<InputJsonSchema>(schema.properties ?? {});

  return (
    <Section.Root>
      <Section.Header
        title={t`Properties`}
        description={description ?? t`The data sent with each event`}
      />
      <Table>
        <TableRow
          gridTemplateColumns={EVENT_PROPERTY_TABLE_GRID_TEMPLATE_COLUMNS}
        >
          <TableHeader>{t`Name`}</TableHeader>
          <TableHeader>{t`API name`}</TableHeader>
          <TableHeader>{t`Data type`}</TableHeader>
          <TableHeader>{t`Required`}</TableHeader>
        </TableRow>
        <TableBody>
          {isNonEmptyArray(properties) ? (
            properties.map(([propertyName, propertySchema]) => (
              <TableRow
                key={propertyName}
                gridTemplateColumns={EVENT_PROPERTY_TABLE_GRID_TEMPLATE_COLUMNS}
              >
                <TableCell
                  color={themeCssVariables.font.color.primary}
                  minWidth="0"
                >
                  <OverflowingTextWithTooltip
                    text={propertySchema.label ?? propertyName}
                  />
                </TableCell>
                <TableCell minWidth="0">
                  <OverflowingTextWithTooltip text={propertyName} />
                </TableCell>
                <TableCell>
                  <SettingsObjectFieldDataType
                    value={getEventPropertyFieldType(propertySchema)}
                  />
                </TableCell>
                <TableCell>
                  {schema.required?.includes(propertyName) ? t`Yes` : t`No`}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableCell color={themeCssVariables.font.color.tertiary}>
              {t`This event has no properties`}
            </TableCell>
          )}
        </TableBody>
      </Table>
    </Section.Root>
  );
};
