import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

import { EventFieldDiffValue } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValue';
import { EventFieldDiffValueEffect } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValueEffect';
import { isFieldDiffValueEmpty } from '@/activities/timeline-activities/utils/isFieldDiffValueEmpty';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';

const StyledEmptyValue = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

type EventFieldDiffValueOrEmptyProps = {
  value: unknown;
  recordStoreId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem: FieldMetadataItem;
};

export const EventFieldDiffValueOrEmpty = ({
  value,
  recordStoreId,
  objectMetadataItem,
  fieldMetadataItem,
}: EventFieldDiffValueOrEmptyProps) => {
  const { t } = useLingui();

  if (isFieldDiffValueEmpty({ fieldMetadataItem, value })) {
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
      />
    </>
  );
};
