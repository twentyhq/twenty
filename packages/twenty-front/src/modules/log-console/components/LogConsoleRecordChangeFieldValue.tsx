import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { EventFieldDiffValue } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValue';
import { EventFieldDiffValueEffect } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValueEffect';
import { isLogConsoleFieldValueEmpty } from '@/log-console/utils/isLogConsoleFieldValueEmpty';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

const StyledEmptyValue = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

type LogConsoleRecordChangeFieldValueProps = {
  value: unknown;
  recordStoreId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem: FieldMetadataItem;
};

export const LogConsoleRecordChangeFieldValue = ({
  value,
  recordStoreId,
  objectMetadataItem,
  fieldMetadataItem,
}: LogConsoleRecordChangeFieldValueProps) => {
  const { t } = useLingui();

  if (isLogConsoleFieldValueEmpty({ fieldMetadataItem, value })) {
    return <StyledEmptyValue>{t`Empty`}</StyledEmptyValue>;
  }

  return (
    <>
      <EventFieldDiffValueEffect
        diffArtificialRecordStoreId={recordStoreId}
        diffRecord={value as Record<string, unknown>}
        mainObjectMetadataItem={objectMetadataItem}
        fieldMetadataItem={fieldMetadataItem}
      />
      <EventFieldDiffValue
        diffArtificialRecordStoreId={recordStoreId}
        mainObjectMetadataItem={objectMetadataItem}
        fieldMetadataItem={fieldMetadataItem}
        diffValue={value}
      />
    </>
  );
};
