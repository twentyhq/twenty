import { FieldVisibilitySettings } from '@/side-panel/pages/page-layout/components/FieldVisibilitySettings';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useWidgetInEditMode } from '@/side-panel/pages/page-layout/hooks/useWidgetInEditMode';
import { isDefined } from 'twenty-shared/utils';

export const SidePanelFieldVisibilitySubPage = () => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { widgetInEditMode } = useWidgetInEditMode(pageLayoutId);

  if (!isDefined(widgetInEditMode)) {
    return null;
  }

  return (
    <FieldVisibilitySettings
      pageLayoutId={pageLayoutId}
      widgetId={widgetInEditMode.id}
    />
  );
};
