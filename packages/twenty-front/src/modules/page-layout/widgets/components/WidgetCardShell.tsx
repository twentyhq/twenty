import { usePageLayoutContentContext } from '@/page-layout/contexts/PageLayoutContentContext';
import { isWidgetHighlightedByDashboardDateFilterComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/isWidgetHighlightedByDashboardDateFilterComponentFamilySelector';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { PageLayoutWidgetForbiddenDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetForbiddenDisplay';
import { PageLayoutWidgetInvalidConfigDisplay } from '@/page-layout/widgets/components/PageLayoutWidgetInvalidConfigDisplay';
import { WidgetContentRenderer } from '@/page-layout/widgets/components/WidgetContentRenderer';
import { WidgetComponentInstanceContext } from '@/page-layout/widgets/states/contexts/WidgetComponentInstanceContext';
import { type WidgetAccessDenialInfo } from '@/page-layout/widgets/types/WidgetAccessDenialInfo';
import { type WidgetCardVariant } from '@/page-layout/widgets/types/WidgetCardVariant';
import { getWidgetCardContentPadding } from '@/page-layout/widgets/utils/getWidgetCardContentPadding';
import { isViewportFillingWidget } from '@/page-layout/widgets/utils/isViewportFillingWidget';
import { WidgetCard } from '@/page-layout/widgets/widget-card/components/WidgetCard';
import { WidgetCardContent } from '@/page-layout/widgets/widget-card/components/WidgetCardContent';
import { PageLayoutWidgetCardHeader } from '@/page-layout/widgets/widget-card/components/PageLayoutWidgetCardHeader';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { styled } from '@linaria/react';
import { Trans } from '@lingui/react/macro';
import { type MouseEvent } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { IconLock } from 'twenty-ui/icon';
import { Text } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from '~/generated-metadata/graphql';

const StyledNoAccessContainer = styled.div`
  align-items: center;
  display: flex;
  justify-content: center;
`;

type WidgetCardShellProps = {
  widget: PageLayoutWidget;
  variant: WidgetCardVariant;
  isEditable: boolean;
  isEditing: boolean;
  isDragging: boolean;
  isResizing: boolean;
  showHeader: boolean;
  hasSectionedContent?: boolean;
  hasAccess: boolean;
  restriction: WidgetAccessDenialInfo;
  onClick?: () => void;
  onRemove: (e?: MouseEvent) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export const WidgetCardShell = ({
  widget,
  variant,
  isEditable,
  isEditing,
  isDragging,
  isResizing,
  showHeader,
  hasSectionedContent = false,
  hasAccess,
  restriction,
  onClick,
  onRemove,
  onMouseEnter,
  onMouseLeave,
}: WidgetCardShellProps) => {
  const theme = useTheme();
  const { layoutMode, presentation } = usePageLayoutContentContext();
  const { currentPageLayout } = useCurrentPageLayoutOrThrow();

  const isHighlightedByDashboardDateFilter =
    useAtomComponentFamilySelectorValue(
      isWidgetHighlightedByDashboardDateFilterComponentFamilySelector,
      widget.id,
    );

  const isVerticalList = layoutMode === PageLayoutTabLayoutMode.VERTICAL_LIST;
  const isFixedHeightIframe =
    currentPageLayout.type === PageLayoutType.RECORD_PAGE &&
    isVerticalList &&
    widget.type === WidgetType.IFRAME &&
    !isViewportFillingWidget(widget);
  const contentPadding = getWidgetCardContentPadding({
    hasSectionedContent,
    isEditable,
    pageLayoutType: currentPageLayout.type,
    presentation,
    variant,
    widgetType: widget.type,
  });

  const dataTestId =
    widget.type === WidgetType.FIELDS ? 'record-fields-widget' : widget.id;

  return (
    <WidgetComponentInstanceContext.Provider value={{ instanceId: widget.id }}>
      <WidgetCard
        headerLess={!showHeader}
        variant={variant}
        isEditable={isEditable}
        onClick={onClick}
        isEditing={isEditing}
        isHighlighted={isEditable && isHighlightedByDashboardDateFilter}
        isDragging={isDragging}
        isResizing={isResizing}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        data-widget-id={widget.id}
        data-testid={dataTestId}
        className="widget"
      >
        {showHeader && (
          <PageLayoutWidgetCardHeader
            className="widget-card-header"
            widgetId={widget.id}
            variant={variant}
            isInEditMode={isEditable}
            hasAccess={hasAccess}
            isResizing={isResizing}
            title={widget.title}
            isTitleQuiet={hasSectionedContent}
            onRemove={onRemove}
            forbiddenDisplay={
              !hasAccess &&
              restriction.type !== 'view' && (
                <PageLayoutWidgetForbiddenDisplay
                  widgetId={widget.id}
                  restriction={restriction}
                />
              )
            }
          />
        )}

        <WidgetCardContent
          variant={variant}
          hasHeader={showHeader}
          isEditable={isEditable}
          hasInteractiveContent={
            widget.type === WidgetType.RECORD_TABLE ||
            widget.type === WidgetType.STANDALONE_RICH_TEXT
          }
          isFixedHeight={isFixedHeightIframe}
          contentPadding={contentPadding}
        >
          {hasAccess ? (
            <ErrorBoundary
              FallbackComponent={PageLayoutWidgetInvalidConfigDisplay}
              resetKeys={[
                widget.id,
                widget.configuration,
                widget.objectMetadataId,
              ]}
            >
              <WidgetContentRenderer widget={widget} />
            </ErrorBoundary>
          ) : (
            <StyledNoAccessContainer>
              {restriction.type === 'view' ? (
                <Text color="secondary">
                  <Trans>View unavailable</Trans>
                </Text>
              ) : (
                <IconLock
                  color={theme.font.color.tertiary}
                  stroke={theme.icon.stroke.sm}
                />
              )}
            </StyledNoAccessContainer>
          )}
        </WidgetCardContent>
      </WidgetCard>
    </WidgetComponentInstanceContext.Provider>
  );
};
