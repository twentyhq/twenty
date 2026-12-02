import { pageLayoutWidgetsByTabIdSelector } from '@/page-layout/states/selectors/pageLayoutWidgetsByTabIdSelector';
import { findPageLayoutWidgetsReadingField } from '@/page-layout/utils/findPageLayoutWidgetsReadingField';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const usePageLayoutWidgetsReadingField = ({
  fieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string;
}) => {
  const pageLayoutWidgetsByTabId = useAtomStateValue(
    pageLayoutWidgetsByTabIdSelector,
  );

  return {
    pageLayoutWidgetsReadingField: findPageLayoutWidgetsReadingField({
      pageLayoutWidgets: [...pageLayoutWidgetsByTabId.values()].flat(),
      fieldUniversalIdentifier,
    }),
  };
};
