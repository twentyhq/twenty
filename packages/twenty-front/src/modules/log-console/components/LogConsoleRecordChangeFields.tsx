import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useId } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { EventRelationFieldDiffValues } from '@/activities/timeline-activities/rows/main-object/components/EventRelationFieldDiffValues';
import { EventFieldDiffValueOrEmpty } from '@/activities/timeline-activities/rows/main-object/components/EventFieldDiffValueOrEmpty';
import { LOG_CONSOLE_RECORD_ACTIONS } from '@/log-console/constants/LogConsoleRecordActions';
import { getLogConsoleRecordChangeFieldDiffs } from '@/log-console/utils/getLogConsoleRecordChangeFieldDiffs';
import { isFieldDiffValueEmpty } from '@/activities/timeline-activities/utils/isFieldDiffValueEmpty';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { DetailFieldRow } from '@/ui/layout/details/components/DetailFieldRow';
import { DetailFieldsCard } from '@/ui/layout/details/components/DetailFieldsCard';
import { type EventLogRecord } from '~/generated-metadata/graphql';

const StyledPreviousAndNewValues = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledArrow = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  flex-shrink: 0;
`;

type LogConsoleRecordChangeFieldsProps = {
  entry: Pick<EventLogRecord, 'event' | 'properties'>;
  objectMetadataItem: EnrichedObjectMetadataItem;
  leadingRow?: ReactNode;
  emptyDescription?: string;
  isTitleShown?: boolean;
  shouldShowPreviousValues?: boolean;
};

export const LogConsoleRecordChangeFields = ({
  entry,
  objectMetadataItem,
  leadingRow,
  emptyDescription,
  isTitleShown = true,
  shouldShowPreviousValues = false,
}: LogConsoleRecordChangeFieldsProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const diffId = useId();

  const action = LOG_CONSOLE_RECORD_ACTIONS[entry.event];
  const fieldDiffs = getLogConsoleRecordChangeFieldDiffs({
    entry,
    objectMetadataItem,
  });

  const hasFieldDiffs = isNonEmptyArray(fieldDiffs);
  const hasLeadingRow = isDefined(leadingRow);

  if (
    !isDefined(action) ||
    (!isDefined(action.valuesTitle) && !hasLeadingRow) ||
    (!hasFieldDiffs && !hasLeadingRow && !isDefined(emptyDescription))
  ) {
    return null;
  }

  const displayedSnapshot = action.valuesSnapshot ?? 'after';

  return (
    <Section.Root>
      {isTitleShown && isDefined(action.valuesTitle) && (
        <Section.Header
          title={t(action.valuesTitle)}
          description={hasFieldDiffs ? undefined : emptyDescription}
        />
      )}
      {(hasFieldDiffs || hasLeadingRow) && (
        <DetailFieldsCard>
          {leadingRow}
          {fieldDiffs.map((fieldDiff) => {
            const { key, fieldMetadataItem, before } = fieldDiff;
            const value = fieldDiff[displayedSnapshot];
            const recordStoreId = `${diffId}-${key}`;
            const hasPreviousValue =
              shouldShowPreviousValues &&
              !isDefined(action.valuesSnapshot) &&
              !isFieldDiffValueEmpty({
                fieldMetadataItem,
                value: before,
              });

            const newValue = (
              <EventFieldDiffValueOrEmpty
                value={value}
                recordStoreId={recordStoreId}
                objectMetadataItem={objectMetadataItem}
                fieldMetadataItem={fieldMetadataItem}
              />
            );

            const getFieldValueContent = () => {
              if (fieldMetadataItem.type === FieldMetadataType.RELATION) {
                return (
                  <EventRelationFieldDiffValues
                    fieldDiff={
                      isDefined(action.valuesSnapshot)
                        ? { before: value, after: value }
                        : { before, after: fieldDiff.after }
                    }
                    fieldMetadataItem={fieldMetadataItem}
                  />
                );
              }

              if (!hasPreviousValue) {
                return newValue;
              }

              return (
                <StyledPreviousAndNewValues>
                  <EventFieldDiffValueOrEmpty
                    value={before}
                    recordStoreId={`${recordStoreId}-before`}
                    objectMetadataItem={objectMetadataItem}
                    fieldMetadataItem={fieldMetadataItem}
                  />
                  <StyledArrow>→</StyledArrow>
                  {newValue}
                </StyledPreviousAndNewValues>
              );
            };

            return (
              <DetailFieldRow
                key={key}
                Icon={getIcon(fieldMetadataItem.icon)}
                label={fieldMetadataItem.label}
              >
                <ErrorBoundary fallbackRender={() => null}>
                  {getFieldValueContent()}
                </ErrorBoundary>
              </DetailFieldRow>
            );
          })}
        </DetailFieldsCard>
      )}
    </Section.Root>
  );
};
