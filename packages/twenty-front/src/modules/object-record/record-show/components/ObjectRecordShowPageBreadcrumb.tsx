import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useRecordIndexLabel } from '@/object-record/record-index/hooks/useRecordIndexLabel';
import { RecordBreadcrumbAvatar } from '@/object-record/record-show/components/RecordBreadcrumbAvatar';
import { useNavigateToParentRecordIndex } from '@/object-record/record-show/hooks/useNavigateToParentRecordIndex';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useRecordIdentifierTitle } from '@/object-record/record-show/hooks/useRecordIdentifierTitle';
import { useRecordShowPageGroupByBreadcrumbInfo } from '@/object-record/record-show/hooks/useRecordShowPageGroupByBreadcrumbInfo';
import { useRecordPositionInView } from '@/object-record/record-show/hooks/useRecordPositionInView';
import { getRecordShowPageBreadcrumbPaginationLabel } from '@/object-record/record-show/utils/getRecordShowPageBreadcrumbPaginationLabel';
import { getRecordAvatarDataFromObjectRecordIdentifier } from '@/object-record/utils/getRecordAvatarDataFromObjectRecordIdentifier';
import { RecordTitleCell } from '@/object-record/record-title-cell/components/RecordTitleCell';
import { RecordTitleCellContainerType } from '@/object-record/record-title-cell/types/RecordTitleCellContainerType';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledEditableTitleContainer = styled.div`
  align-items: center;
  display: flex;
  flex-direction: row;
  overflow-x: hidden;
  width: 100%;
`;

const StyledEditableTitlePrefix = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  cursor: pointer;
  display: flex;
  flex-direction: row;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledBreadcrumbPrefixObjectIcon = styled.div`
  display: flex;
  flex-shrink: 0;
  opacity: 0.64;
`;

const StyledTitle = styled.div<{ isEmphasized: boolean }>`
  font-size: ${({ isEmphasized }) =>
    isEmphasized ? themeCssVariables.font.size.md : 'inherit'};
  font-weight: ${({ isEmphasized }) =>
    isEmphasized ? themeCssVariables.font.weight.semiBold : 'inherit'};
  max-width: 100%;
  overflow: hidden;
  width: fit-content;
`;

const StyledAvatarContainer = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.transparent.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  margin-right: ${themeCssVariables.spacing[0.5]};
  padding: ${themeCssVariables.spacing[1]};
`;

const StyledPaginationInformation = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
`;

export const ObjectRecordShowPageBreadcrumb = ({
  objectNameSingular,
  objectRecordId,
  isRecordIdentifierBarHidden = false,
}: {
  objectNameSingular: string;
  objectRecordId: string;
  isRecordIdentifierBarHidden?: boolean;
}) => {
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const isMobile = useIsMobile();

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });
  const recordIndexLabel = useRecordIndexLabel(objectMetadataItem);

  const labelIdentifierFieldMetadataItem =
    getLabelIdentifierFieldMetadataItem(objectMetadataItem);
  const { loading } = useFindOneRecord({
    objectNameSingular,
    objectRecordId,
    recordGqlFields: {
      [labelIdentifierFieldMetadataItem?.name ?? 'name']: true,
    },
  });

  const {
    recordIdentifier,
    avatarImageIdentifierFieldMetadataItem,
    titleFieldContextValue,
  } = useRecordIdentifierTitle({
    objectNameSingular,
    objectRecordId,
  });

  const position = useRecordPositionInView({
    objectNameSingular,
    objectRecordId,
    shouldSkip: isMobile,
  });
  const navigateToIndexView = useNavigateToParentRecordIndex({
    objectNamePlural: objectMetadataItem.namePlural,
    objectRecordId,
  });

  const { viewName, groupValueLabel, isGroupByActive, isGroupValueLoading } =
    useRecordShowPageGroupByBreadcrumbInfo({
      objectNameSingular,
      objectRecordId,
      shouldSkip: isMobile,
    });

  const { formatNumber } = useNumberFormat();

  if (!loading && isInitialLoad) {
    setIsInitialLoad(false);
  }

  if (isInitialLoad && loading) {
    return null;
  }

  return (
    <StyledEditableTitleContainer data-testid="top-bar-title">
      {isMobile ? (
        isDefined(recordIdentifier) && (
          <StyledAvatarContainer>
            <RecordAvatar
              recordChipData={getRecordAvatarDataFromObjectRecordIdentifier(
                recordIdentifier,
              )}
              size="md"
            />
          </StyledAvatarContainer>
        )
      ) : (
        <>
          <StyledEditableTitlePrefix onClick={navigateToIndexView}>
            <StyledBreadcrumbPrefixObjectIcon>
              <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />
            </StyledBreadcrumbPrefixObjectIcon>
            {recordIndexLabel}
            <span>{' / '}</span>
          </StyledEditableTitlePrefix>
          {isRecordIdentifierBarHidden && isDefined(recordIdentifier) && (
            <RecordBreadcrumbAvatar
              objectNameSingular={objectNameSingular}
              objectRecordId={objectRecordId}
              recordIdentifier={recordIdentifier}
              avatarFieldMetadataItem={avatarImageIdentifierFieldMetadataItem}
            />
          )}
        </>
      )}
      <StyledTitle isEmphasized={isMobile}>
        <FieldContext.Provider value={titleFieldContextValue}>
          <RecordTitleCell
            sizeVariant={isMobile ? 'sm' : 'xs'}
            containerType={RecordTitleCellContainerType.PageHeader}
          />
        </FieldContext.Provider>
      </StyledTitle>
      {!isMobile && isDefined(position) && (
        <StyledPaginationInformation>
          {getRecordShowPageBreadcrumbPaginationLabel({
            rank: formatNumber(position.rankInView + 1),
            total: formatNumber(position.totalCount),
            isGroupByActive,
            viewName,
            isGroupValueLoading,
            groupValueLabel,
          })}
        </StyledPaginationInformation>
      )}
    </StyledEditableTitleContainer>
  );
};
