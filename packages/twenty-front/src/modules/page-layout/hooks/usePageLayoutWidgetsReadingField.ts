import { metadataStoreStatusFamilySelector } from '@/metadata-store/states/metadataStoreStatusFamilySelector';
import { pageLayoutWidgetsByTabIdSelector } from '@/page-layout/states/selectors/pageLayoutWidgetsByTabIdSelector';
import { findPageLayoutWidgetsReadingField } from '@/page-layout/utils/findPageLayoutWidgetsReadingField';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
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
  const pageLayoutWidgetsStatus = useAtomFamilySelectorValue(
    metadataStoreStatusFamilySelector,
    'pageLayoutWidgets',
  );
  const arePageLayoutWidgetsLoaded = pageLayoutWidgetsStatus !== 'empty';

  if (!isDefined(fieldUniversalIdentifier)) {
    return { pageLayoutWidgetsReadingField: [], arePageLayoutWidgetsLoaded };
  }

  return {
    pageLayoutWidgetsReadingField: findPageLayoutWidgetsReadingField({
      pageLayoutWidgets: [...pageLayoutWidgetsByTabId.values()]
        .flat()
        .filter(({ isActive }) => isActive),
      fieldUniversalIdentifier,
    }),
    arePageLayoutWidgetsLoaded,
  };
};
