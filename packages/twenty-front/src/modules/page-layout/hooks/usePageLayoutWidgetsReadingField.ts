import { pageLayoutWidgetsByTabIdSelector } from '@/page-layout/states/selectors/pageLayoutWidgetsByTabIdSelector';
import { findPageLayoutWidgetsReadingField } from '@/page-layout/utils/findPageLayoutWidgetsReadingField';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

export const usePageLayoutWidgetsReadingField = ({
  fieldUniversalIdentifier,
}: {
  fieldUniversalIdentifier: string | undefined;
}) => {
  const pageLayoutWidgetsByTabId = useAtomStateValue(
    pageLayoutWidgetsByTabIdSelector,
  );

  if (!isDefined(fieldUniversalIdentifier)) {
    return { pageLayoutWidgetsReadingField: [] };
  }

  return {
    pageLayoutWidgetsReadingField: findPageLayoutWidgetsReadingField({
      pageLayoutWidgets: [...pageLayoutWidgetsByTabId.values()].flat(),
      fieldUniversalIdentifier,
    }),
  };
};
