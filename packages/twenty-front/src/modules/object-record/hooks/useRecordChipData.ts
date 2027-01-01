import { recordChipGeneratorsSelector } from '@/object-metadata/states/recordChipGeneratorsSelector';
import { type RecordChipData } from '@/object-record/record-field/ui/types/RecordChipData';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

type UseRecordChipDataArgs = {
  objectNameSingular: string;
  record: ObjectRecord;
};
type UseRecordChipDataReturnType = {
  recordChipData: RecordChipData;
};
export const useRecordChipData = ({
  objectNameSingular,
  record,
}: UseRecordChipDataArgs): UseRecordChipDataReturnType => {
  const { identifierChipGeneratorPerObject } = useAtomStateValue(
    recordChipGeneratorsSelector,
  );

  const identifierChipGenerator =
    identifierChipGeneratorPerObject[objectNameSingular];

  if (!isDefined(identifierChipGenerator)) {
    throw new Error(
      doNotTranslate(
        `No identifier chip generator found for object name singular: ${objectNameSingular}`,
      ),
    );
  }

  return {
    recordChipData: identifierChipGenerator(record),
  };
};
