import { type MouseEvent, type ReactNode } from 'react';

import { widgetCardHoveredComponentFamilyState } from '@/page-layout/widgets/states/widgetCardHoveredComponentFamilyState';
import { widgetHeaderCountComponentFamilyState } from '@/page-layout/widgets/states/widgetHeaderCountComponentFamilyState';
import { type WidgetCardVariant } from '@/page-layout/widgets/types/WidgetCardVariant';
import { WidgetCardHeader } from '@/page-layout/widgets/widget-card/components/WidgetCardHeader';
import { WidgetCardHeaderActionsRenderer } from '@/page-layout/widgets/widget-card/components/WidgetCardHeaderActionsRenderer';
import { useAtomComponentFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentFamilyStateValue';

type PageLayoutWidgetCardHeaderProps = {
  widgetId: string;
  variant: WidgetCardVariant;
  isInEditMode: boolean;
  hasAccess?: boolean;
  isResizing?: boolean;
  title: string;
  isTitleQuiet?: boolean;
  onRemove?: (e?: MouseEvent) => void;
  forbiddenDisplay?: ReactNode;
  className?: string;
};

export const PageLayoutWidgetCardHeader = ({
  widgetId,
  variant,
  isInEditMode,
  hasAccess = true,
  isResizing,
  title,
  isTitleQuiet,
  onRemove,
  forbiddenDisplay,
  className,
}: PageLayoutWidgetCardHeaderProps) => {
  const widgetCardHovered = useAtomComponentFamilyStateValue(
    widgetCardHoveredComponentFamilyState,
    widgetId,
  );
  const widgetHeaderCount = useAtomComponentFamilyStateValue(
    widgetHeaderCountComponentFamilyState,
    widgetId,
  );

  return (
    <WidgetCardHeader
      className={className}
      variant={variant}
      isInEditMode={isInEditMode}
      isHovered={widgetCardHovered}
      count={hasAccess ? widgetHeaderCount : undefined}
      actions={hasAccess && <WidgetCardHeaderActionsRenderer />}
      isResizing={isResizing}
      title={title}
      isTitleQuiet={isTitleQuiet}
      onRemove={onRemove}
      forbiddenDisplay={forbiddenDisplay}
    />
  );
};
