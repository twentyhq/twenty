import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useRecordIdentifierTitle } from '@/object-record/record-show/hooks/useRecordIdentifierTitle';
import { useRecordShowPageGroupByBreadcrumbInfo } from '@/object-record/record-show/hooks/useRecordShowPageGroupByBreadcrumbInfo';
import { useRecordShowPagePagination } from '@/object-record/record-show/hooks/useRecordShowPagePagination';
import { getRecordShowPageBreadcrumbPaginationLabel } from '@/object-record/record-show/utils/getRecordShowPageBreadcrumbPaginationLabel';
import { RecordTitleCell } from '@/object-record/record-title-cell/components/RecordTitleCell';
import { RecordTitleCellContainerType } from '@/object-record/record-title-cell/types/RecordTitleCellContainerType';
import { SplitViewPaneTrail } from '@/object-record/record-split-view/components/SplitViewPaneTrail';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { useContext, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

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
  objectLabel,
  labelIdentifierFieldMetadataItem,
}: {
  objectNameSingular: string;
  objectRecordId: string;
  objectLabel: string;
  labelIdentifierFieldMetadataItem?: FieldMetadataItem;
}) => {
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const isMobile = useIsMobile();
  const isInSecondPane = useContext(SplitViewPaneContext)?.pane === 'second';

  const { loading } = useFindOneRecord({
    objectNameSingular,
    objectRecordId,
    recordGqlFields: {
      [labelIdentifierFieldMetadataItem?.name ?? 'name']: true,
    },
  });

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { recordIdentifier, titleFieldContextValue } = useRecordIdentifierTitle(
    {
      objectNameSingular,
      objectRecordId,
    },
  );

  const { navigateToIndexView, rankInView, totalCount } =
    useRecordShowPagePagination(objectNameSingular, objectRecordId);

  const { viewName, groupValueLabel, isGroupByActive, isGroupValueLoading } =
    useRecordShowPageGroupByBreadcrumbInfo({
      objectNameSingular,
      objectRecordId,
    });

  const { formatNumber } = useNumberFormat();

  const paginationInformation = getRecordShowPageBreadcrumbPaginationLabel({
    rank: formatNumber(rankInView + 1),
    total: formatNumber(totalCount),
    isGroupByActive,
    viewName,
    isGroupValueLoading,
    groupValueLabel,
  });

  if (!loading && isInitialLoad) {
    setIsInitialLoad(false);
  }

  if (isInitialLoad && loading) {
    return null;
  }

  return (
    <StyledEditableTitleContainer data-testid="top-bar-title">
      <SplitViewPaneTrail />
      {isMobile && isDefined(recordIdentifier) && (
        <StyledAvatarContainer>
          <Avatar
            src={getAbsoluteImageUrl(recordIdentifier.avatarUrl)}
            name={recordIdentifier.name}
            colorSeed={objectRecordId}
            size="md"
            shape={recordIdentifier.avatarShape ?? undefined}
          />
        </StyledAvatarContainer>
      )}
      {!isMobile && !isInSecondPane && (
        <StyledEditableTitlePrefix
          onClick={() => {
            navigateToIndexView();
          }}
        >
          <StyledBreadcrumbPrefixObjectIcon>
            <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />
          </StyledBreadcrumbPrefixObjectIcon>
          {objectLabel}
          <span>{' / '}</span>
        </StyledEditableTitlePrefix>
      )}
      <StyledTitle isEmphasized={isMobile}>
        <FieldContext.Provider value={titleFieldContextValue}>
          <RecordTitleCell
            sizeVariant={isMobile ? 'sm' : 'xs'}
            containerType={RecordTitleCellContainerType.PageHeader}
          />
        </FieldContext.Provider>
      </StyledTitle>
      {!isMobile && (
        <StyledPaginationInformation>
          {paginationInformation}
        </StyledPaginationInformation>
      )}
    </StyledEditableTitleContainer>
  );
};
