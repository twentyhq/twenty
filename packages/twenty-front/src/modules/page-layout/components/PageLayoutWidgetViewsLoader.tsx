import { useCurrentPageLayout } from '@/page-layout/hooks/useCurrentPageLayout';
import { getWidgetViewObjectMetadataIds } from '@/page-layout/utils/getWidgetViewObjectMetadataIds';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';

export const PageLayoutWidgetViewsLoader = () => {
  const { currentPageLayout } = useCurrentPageLayout();
  const views = useAtomStateValue(viewsSelector);

  const widgetViewObjectMetadataIds = [
    ...new Set(
      getWidgetViewObjectMetadataIds({
        widgets: currentPageLayout?.tabs.flatMap((tab) => tab.widgets) ?? [],
        views,
      }),
    ),
  ];

  return (
    <>
      {widgetViewObjectMetadataIds.map((objectMetadataId) => (
        <ObjectViewsLoadEffect
          key={objectMetadataId}
          objectMetadataId={objectMetadataId}
        />
      ))}
    </>
  );
};
