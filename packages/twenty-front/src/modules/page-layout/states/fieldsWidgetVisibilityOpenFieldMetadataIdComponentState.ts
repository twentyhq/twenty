import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

import { PageLayoutComponentInstanceContext } from './contexts/PageLayoutComponentInstanceContext';

export const fieldsWidgetVisibilityOpenFieldMetadataIdComponentState =
  createAtomComponentState<string | null>({
    key: 'fieldsWidgetVisibilityOpenFieldMetadataIdComponentState',
    defaultValue: null,
    componentInstanceContext: PageLayoutComponentInstanceContext,
  });
