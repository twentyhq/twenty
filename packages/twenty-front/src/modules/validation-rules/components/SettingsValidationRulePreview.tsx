import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Fragment, type ReactNode, useState } from 'react';
import { EXPRESSION_NOW_VARIABLE_NAME } from 'twenty-shared/constants';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import {
  compileValidationRuleExpression,
  evaluateValidationRuleExpression,
  getExpressionPreviousValueFieldPath,
  isDefined,
  parseExpression,
} from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconChevronDown, IconChevronUp } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { Status } from 'twenty-ui/primitives/data-display';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { RecordChip } from '@/object-record/components/RecordChip';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { SettingsPreviewCard } from '@/settings/components/SettingsPreviewCard';
import { SettingsDataModelPreviewMiniCard } from '@/settings/data-model/components/SettingsDataModelPreviewMiniCard';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { buildValidationRulePreviewRelationGqlFields } from '@/validation-rules/utils/buildValidationRulePreviewRelationGqlFields';
import { formatValidationRulePreviewValue } from '@/validation-rules/utils/formatValidationRulePreviewValue';
import { getValidationRuleEditorFieldChipLabel } from '@/validation-rules/utils/getValidationRuleEditorFieldChipLabel';
import { getValidationRuleErrorMessage } from '@/validation-rules/utils/getValidationRuleErrorMessage';
import { getValidationRulePreviewValue } from '@/validation-rules/utils/getValidationRulePreviewValue';

const PREVIEW_RECORD_COUNT = 3;

const StyledRecordHeader = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-width: 0;
`;

const StyledRecord = styled.div`
  display: flex;
  min-width: 0;
  overflow: hidden;
`;

const StyledStatus = styled.span`
  flex-shrink: 0;
`;

const StyledHeaderEnd = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledNavigation = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[1]};
  margin-right: calc(-1 * ${themeCssVariables.spacing[1]});
`;

const StyledNavigationButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing['0.5']};
`;

const StyledFieldValues = styled.div`
  column-gap: ${themeCssVariables.spacing[2]};
  display: grid;
  font-size: ${themeCssVariables.font.size.md};
  grid-template-columns: fit-content(50%) minmax(0, 1fr);
  line-height: 24px;
  row-gap: ${themeCssVariables.spacing[1]};
`;

const StyledFieldLabel = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledValue = styled.span<{ isEmpty: boolean }>`
  color: ${({ isEmpty }) =>
    isEmpty
      ? themeCssVariables.font.color.light
      : themeCssVariables.font.color.primary};
  min-width: 0;
  overflow-wrap: anywhere;
`;

const StyledPlaceholderRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: 24px;
`;

const StyledPlaceholderBar = styled.div<{ width: number }>`
  background: ${themeCssVariables.background.transparent.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  height: 8px;
  width: ${({ width }) => width}px;
`;

const PLACEHOLDER_ROW_WIDTHS = [
  [72, 120],
  [56, 160],
];

const StyledMuted = styled.div`
  color: ${themeCssVariables.font.color.light};
`;

type SettingsValidationRulePreviewProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fields: ExpressionFieldDescriptor[];
  editorFields: ValidationRuleEditorField[];
  expression: string;
  content: ReactNode;
};

export const SettingsValidationRulePreview = ({
  objectMetadataItem,
  fields,
  editorFields,
  expression,
  content,
}: SettingsValidationRulePreviewProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { getIcon } = useIcons();
  const { objectMetadataItems } = useObjectMetadataItems();
  const [recordIndex, setRecordIndex] = useState(0);

  const compilationResult = compileValidationRuleExpression({
    expression,
    fields,
  });

  const { records, loading } = useFindManyRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    limit: PREVIEW_RECORD_COUNT,
    orderBy: [{ createdAt: 'DescNullsLast' }],
    recordGqlFields: {
      ...generateDepthRecordGqlFieldsFromObject({
        objectMetadataItems,
        objectMetadataItem,
        depth: 0,
      }),
      ...buildValidationRulePreviewRelationGqlFields({
        bindingPaths: compilationResult.isValid
          ? Object.keys(compilationResult.bindings)
          : [],
        fields,
      }),
    },
  });

  const placeholderFieldValues = (
    <StyledFieldValues>
      {PLACEHOLDER_ROW_WIDTHS.map(([labelWidth, valueWidth]) => (
        <Fragment key={labelWidth}>
          <StyledPlaceholderRow>
            <StyledPlaceholderBar width={16} />
            <StyledPlaceholderBar width={labelWidth} />
          </StyledPlaceholderRow>
          <StyledPlaceholderRow>
            <StyledPlaceholderBar width={valueWidth} />
          </StyledPlaceholderRow>
        </Fragment>
      ))}
    </StyledFieldValues>
  );

  if (loading) {
    return (
      <SettingsPreviewCard
        hasPreviewGutter={false}
        preview={
          <SettingsDataModelPreviewMiniCard
            header={
              <StyledPlaceholderRow>
                <StyledPlaceholderBar width={16} />
                <StyledPlaceholderBar width={120} />
              </StyledPlaceholderRow>
            }
          >
            {placeholderFieldValues}
          </SettingsDataModelPreviewMiniCard>
        }
        content={content}
      />
    );
  }

  const record = records[Math.min(recordIndex, records.length - 1)];

  if (!isDefined(record)) {
    return (
      <SettingsPreviewCard
        hasPreviewGutter={false}
        preview={
          <SettingsDataModelPreviewMiniCard
            header={
              <StyledMuted>
                {t`Create a few ${objectMetadataItem.labelPlural} to preview this rule on real records.`}
              </StyledMuted>
            }
          />
        }
        content={content}
      />
    );
  }

  const referencedPaths = compilationResult.isValid
    ? [
        ...new Set(
          parseExpression(expression).variables({
            withMembers: true,
          }),
        ),
      ].filter((path) => path !== EXPRESSION_NOW_VARIABLE_NAME)
    : [];

  const evaluationResult = compilationResult.isValid
    ? evaluateValidationRuleExpression({
        expression,
        record,
        previousRecord: record,
        fields,
        now: new Date().toISOString(),
      })
    : undefined;

  const renderStatus = () => {
    if (!isDefined(evaluationResult)) {
      return null;
    }

    switch (evaluationResult.status) {
      case 'passed':
        return (
          <StyledStatus>
            <Status color="green">{t`Valid`}</Status>
          </StyledStatus>
        );
      case 'failed':
        return (
          <StyledStatus>
            <Status color="red">{t`Blocked`}</Status>
          </StyledStatus>
        );
      case 'errored':
        return (
          <Tooltip
            delay={TooltipDelay.mediumDelay}
            content={getValidationRuleErrorMessage(evaluationResult)}
            side="top"
          >
            <StyledStatus tabIndex={0}>
              <Status color="orange">{t`Error`}</Status>
            </StyledStatus>
          </Tooltip>
        );
    }
  };

  const displayedRecordNumber = records.indexOf(record) + 1;
  const recordCount = records.length;

  return (
    <SettingsPreviewCard
      hasPreviewGutter={false}
      preview={
        <SettingsDataModelPreviewMiniCard
          header={
            <StyledRecordHeader>
              <StyledRecord>
                <RecordChip
                  objectNameSingular={objectMetadataItem.nameSingular}
                  record={record}
                  forceDisableClick
                />
              </StyledRecord>
              <StyledHeaderEnd>
                {renderStatus()}
                <StyledNavigation>
                  {t`Record ${displayedRecordNumber} of ${recordCount}`}
                  <StyledNavigationButtons>
                    <LightIconButton
                      aria-label={t`Previous record`}
                      disabled={displayedRecordNumber === 1}
                      onClick={() => setRecordIndex(displayedRecordNumber - 2)}
                    >
                      <IconChevronUp />
                    </LightIconButton>
                    <LightIconButton
                      aria-label={t`Next record`}
                      disabled={displayedRecordNumber === recordCount}
                      onClick={() => setRecordIndex(displayedRecordNumber)}
                    >
                      <IconChevronDown />
                    </LightIconButton>
                  </StyledNavigationButtons>
                </StyledNavigation>
              </StyledHeaderEnd>
            </StyledRecordHeader>
          }
        >
          {referencedPaths.length > 0 ? (
            <StyledFieldValues>
              {referencedPaths.map((path) => {
                const editorField = editorFields.find(
                  (candidate) => candidate.path === path,
                );
                const fieldLabel = isDefined(editorField)
                  ? getValidationRuleEditorFieldChipLabel(editorField)
                  : path;
                const FieldIcon = isDefined(editorField)
                  ? getIcon(editorField.iconName)
                  : undefined;
                const formattedValue = formatValidationRulePreviewValue(
                  getValidationRulePreviewValue(
                    record,
                    getExpressionPreviousValueFieldPath(path) ?? path,
                  ),
                );

                return (
                  <Fragment key={path}>
                    <StyledFieldLabel>
                      {isDefined(FieldIcon) && (
                        <FieldIcon
                          size={theme.icon.size.md}
                          stroke={theme.icon.stroke.sm}
                        />
                      )}
                      {fieldLabel}
                    </StyledFieldLabel>
                    <StyledValue isEmpty={formattedValue.length === 0}>
                      {formattedValue.length > 0 ? formattedValue : t`Empty`}
                    </StyledValue>
                  </Fragment>
                );
              })}
            </StyledFieldValues>
          ) : (
            placeholderFieldValues
          )}
        </SettingsDataModelPreviewMiniCard>
      }
      content={content}
    />
  );
};
