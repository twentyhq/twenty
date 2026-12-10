import { APPLICATION_ACCESS_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessColumnKeys';
import { type ApplicationAccessColumn } from '@/settings/applications/access/types/ApplicationAccessColumn';
import { type ApplicationAccessValues } from '@/settings/applications/access/types/ApplicationAccessValues';

// The server refuses write access without read, so read follows the other columns
export const toggleApplicationAccessValue = ({
  values,
  requested,
  column,
}: {
  values: ApplicationAccessValues;
  requested: ApplicationAccessValues;
  column: ApplicationAccessColumn;
}): ApplicationAccessValues => {
  const isTurningOn = !values[column];

  if (isTurningOn) {
    return { ...values, [column]: true, read: true };
  }

  if (column === 'read') {
    return Object.fromEntries(
      APPLICATION_ACCESS_COLUMNS.map((accessColumn) => [
        accessColumn,
        requested[accessColumn],
      ]),
    ) as ApplicationAccessValues;
  }

  return { ...values, [column]: false };
};
