import { styled } from '@linaria/react';

import { EventFieldDiffLabel } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffLabel';
import { EventFieldDiffValueOrEmpty } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValueOrEmpty';
import { EventRelationFieldDiffValues } from '@/activities/timeline-activities/rows/main-object/components/EventRelationFieldDiffValues';
import { isFieldDiffValueEmpty } from '@/activities/timeline-activities/utils/isFieldDiffValueEmpty';
import { isRelationFieldChangeValue } from '@/activities/timeline-activities/utils/relationFieldChangeValue';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { FieldMetadataType } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';
import { doNotTranslate } from 'twenty-shared/i18n';

type EventFieldDiffProps = {
  fieldDiff: { before: unknown; after: unknown };
  mainObjectMetadataItem: EnrichedObjectMetadataItem;
  fieldMetadataItem: FieldMetadataItem | undefined;
  diffArtificialRecordStoreId: string;
  shouldShowPreviousValue: boolean;
};

const StyledEventFieldDiffContainer = styled.div`
  align-items: center;
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[1]};
  height: 24px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledArrowContainer = styled.span`
  color: ${themeCssVariables.font.color.secondary};
`;

export const EventFieldDiff = ({
  fieldDiff,
  mainObjectMetadataItem,
  fieldMetadataItem,
  diffArtificialRecordStoreId,
  shouldShowPreviousValue,
}: EventFieldDiffProps) => {
  if (!fieldMetadataItem) {
    throw new Error(doNotTranslate('fieldMetadataItem is required'));
  }

  const isRelationFieldDiff =
    fieldMetadataItem.type === FieldMetadataType.RELATION &&
    (isRelationFieldChangeValue(fieldDiff.before) ||
      isRelationFieldChangeValue(fieldDiff.after));

  if (isRelationFieldDiff) {
    return (
      <StyledEventFieldDiffContainer>
        <EventFieldDiffLabel fieldMetadataItem={fieldMetadataItem} />
        {!shouldShowPreviousValue && (
          <StyledArrowContainer>→</StyledArrowContainer>
        )}
        <EventRelationFieldDiffValues
          fieldDiff={fieldDiff}
          fieldMetadataItem={fieldMetadataItem}
          shouldShowPreviousValue={shouldShowPreviousValue}
        />
      </StyledEventFieldDiffContainer>
    );
  }

  // Actor changes are noise, and relation diffs reaching here have no record to display.
  const isPreviousValueSupported =
    fieldMetadataItem.type !== FieldMetadataType.ACTOR &&
    fieldMetadataItem.type !== FieldMetadataType.RELATION &&
    fieldMetadataItem.type !== FieldMetadataType.MORPH_RELATION;

  const hasPreviousValue =
    shouldShowPreviousValue &&
    isPreviousValueSupported &&
    !isFieldDiffValueEmpty({ fieldMetadataItem, value: fieldDiff.before });

  return (
    <StyledEventFieldDiffContainer>
      <EventFieldDiffLabel fieldMetadataItem={fieldMetadataItem} />
      {hasPreviousValue && (
        <EventFieldDiffValueOrEmpty
          value={fieldDiff.before}
          recordStoreId={`${diffArtificialRecordStoreId}-before`}
          objectMetadataItem={mainObjectMetadataItem}
          fieldMetadataItem={fieldMetadataItem}
        />
      )}
      <StyledArrowContainer>→</StyledArrowContainer>
      <EventFieldDiffValueOrEmpty
        value={fieldDiff.after}
        recordStoreId={diffArtificialRecordStoreId}
        objectMetadataItem={mainObjectMetadataItem}
        fieldMetadataItem={fieldMetadataItem}
      />
    </StyledEventFieldDiffContainer>
  );
};
