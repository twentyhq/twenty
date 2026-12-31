import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconArrowUpRight } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { LogConsoleRecordChangeFields } from '@/log-console/components/LogConsoleRecordChangeFields';
import { LOG_CONSOLE_RECORD_ACTIONS } from '@/log-console/constants/LogConsoleRecordActions';
import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { useOpenRecordShowPage } from '@/object-record/record-index/hooks/useOpenRecordShowPage';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type EventLogRecord } from '~/generated-metadata/graphql';

const StyledRecordChange = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledOpenRecordButton = styled(Button)`
  align-self: flex-start;
`;

type LogConsoleRecordChangeDetailProps = {
  entry: EventLogRecord;
};

export const LogConsoleRecordChangeDetail = ({
  entry,
}: LogConsoleRecordChangeDetailProps) => {
  const { t } = useLingui();
  const { openRecordShowPage } = useOpenRecordShowPage();
  const objectMetadataItemsByIdMap = useAtomStateValue(
    objectMetadataItemsByIdMapSelector,
  );

  const action = LOG_CONSOLE_RECORD_ACTIONS[entry.event];
  const objectMetadataItem = objectMetadataItemsByIdMap.get(
    entry.objectMetadataId ?? '',
  );
  const recordSnapshot = entry.properties?.after ?? entry.properties?.before;

  if (!isDefined(action) || !isDefined(objectMetadataItem)) {
    return null;
  }

  return (
    <StyledRecordChange>
      <LogConsoleRecordChangeFields
        entry={entry}
        objectMetadataItem={objectMetadataItem}
        emptyDescription={
          isDefined(recordSnapshot)
            ? undefined
            : t`Permanently deleted records keep no values.`
        }
      />
      {isDefined(recordSnapshot) && isDefined(recordSnapshot.id) && (
        <StyledOpenRecordButton
          size="sm"
          startIcon={<IconArrowUpRight />}
          onClick={() =>
            openRecordShowPage({
              recordId: recordSnapshot.id,
              objectNameSingular: objectMetadataItem.nameSingular,
              shouldOpenBesideCurrentPage: true,
            })
          }
        >
          {t`Open record`}
        </StyledOpenRecordButton>
      )}
    </StyledRecordChange>
  );
};
