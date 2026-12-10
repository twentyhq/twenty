import { usePageLayoutContentContext } from '@/page-layout/contexts/PageLayoutContentContext';
import { isWidgetHighlightedByDashboardDateFilterComponentFamilySelector } from '@/page-layout/dashboard-filters/states/selectors/isWidgetHighlightedByDashboardDateFilterComponentFamilySelector';
import { useCurrentPageLayoutOrThrow } from '@/page-layout/hooks/useCurrentPageLayoutOrThrow';
import { useDeletePageLayoutWidget } from '@/page-layout/hooks/useDeletePageLayoutWidget';
import { useIsPageLayoutInEditMode } from '@/page-layout/hooks/useIsPageLayoutInEditMode';
import { useIsSideColumnContext } from '@/page-layout/hooks/useIsSideColumnContext';
import { pageLayoutDraggingWidgetIdComponentState } from '@/page-layout/states/pageLayoutDraggingWidgetIdComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import { pageLayoutResizingWidgetIdComponentState } from '@/page-layout/states/pageLayoutResizingWidgetIdComponentState';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { useWidgetPermissions } from '@/page-layout/widgets/hooks/useWidgetPermissions';
import { widgetCardHoveredComponentFamilyState } from '@/page-layout/widgets/states/widgetCardHoveredComponentFamilyState';
import { getWidgetCardVariant } from '@/page-layout/widgets/utils/getWidgetCardVariant';
import { getWidgetHeaderActionDefinition } from '@/page-layout/widgets/utils/getWidgetHeaderActionDefinition';
import { useOpenWidgetSettingsInSidePanel } from '@/side-panel/hooks/useOpenWidgetSettingsInSidePanel';
import { useAtomComponentFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilySelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentFamilyState';
import { type MouseEvent } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { WidgetType } from '~/generated-metadata/graphql';

type UseWidgetRendererStateParams = {
  widget: PageLayoutWidget;
  hasSectionedContent: boolean;
};

export const useWidgetRendererState = ({
  widget,
  hasSectionedContent,
}: UseWidgetRendererStateParams) => {
  const { deletePageLayoutWidget } = useDeletePageLayoutWidget();
  const { openWidgetSettingsInSidePanel } = useOpenWidgetSettingsInSidePanel();

  const isPageLayoutInEditMode = useIsPageLayoutInEditMode();

  const pageLayoutDraggingWidgetId = useAtomComponentStateValue(
    pageLayoutDraggingWidgetIdComponentState,
  );

  const pageLayoutResizingWidgetId = useAtomComponentStateValue(
    pageLayoutResizingWidgetIdComponentState,
  );

  const pageLayoutEditingWidgetId = useAtomComponentStateValue(
    pageLayoutEditingWidgetIdComponentState,
  );

  const isHighlightedByDashboardDateFilter =
    useAtomComponentFamilySelectorValue(
      isWidgetHighlightedByDashboardDateFilterComponentFamilySelector,
      widget.id,
    );

  const isEditing = pageLayoutEditingWidgetId === widget.id;
  const isDragging = pageLayoutDraggingWidgetId === widget.id;
  const isResizing = pageLayoutResizingWidgetId === widget.id;
  const isHighlighted =
    isPageLayoutInEditMode && isHighlightedByDashboardDateFilter;

  const { hasAccess, restriction } = useWidgetPermissions(widget);

  const { isSideColumnContext } = useIsSideColumnContext();

  const { presentation } = usePageLayoutContentContext();

  const { currentPageLayout } = useCurrentPageLayoutOrThrow();

  const isHeaderHiddenInViewMode =
    widget.type === WidgetType.STANDALONE_RICH_TEXT ||
    widget.type === WidgetType.EMAIL_THREAD ||
    widget.type === WidgetType.MESSAGE_CAMPAIGN_BODY ||
    widget.type === WidgetType.MESSAGE_CAMPAIGN_DETAILS ||
    widget.type === WidgetType.WORKFLOW ||
    widget.type === WidgetType.WORKFLOW_VERSION ||
    widget.type === WidgetType.WORKFLOW_RUN ||
    widget.type === WidgetType.CHAT ||
    hasSectionedContent;
  const hideHeaderInViewMode =
    isHeaderHiddenInViewMode && !isPageLayoutInEditMode;

  const hasHeaderAction = isDefined(getWidgetHeaderActionDefinition(widget));

  const showHeader =
    presentation === 'solo' ? hasHeaderAction : !hideHeaderInViewMode;

  const handleClick = () => {
    openWidgetSettingsInSidePanel({
      widgetId: widget.id,
      widgetType: widget.type,
    });
  };

  const handleRemove = (e?: MouseEvent) => {
    e?.stopPropagation();
    deletePageLayoutWidget(widget.id);
  };

  const setWidgetCardHovered = useSetAtomComponentFamilyState(
    widgetCardHoveredComponentFamilyState,
    widget.id,
  );

  const handleMouseEnter = () => {
    setWidgetCardHovered(true);
  };

  const handleMouseLeave = () => {
    setWidgetCardHovered(false);
  };

  const variant = getWidgetCardVariant({
    isSideColumnContext,
    pageLayoutType: currentPageLayout.type,
    presentation,
  });

  return {
    isPageLayoutInEditMode,
    isEditing,
    isDragging,
    isResizing,
    isHighlighted,
    hasAccess,
    restriction,
    showHeader,
    variant,
    handleClick,
    handleRemove,
    handleMouseEnter,
    handleMouseLeave,
  };
};
