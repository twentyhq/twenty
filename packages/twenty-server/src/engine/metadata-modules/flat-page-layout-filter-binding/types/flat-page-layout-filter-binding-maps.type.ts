import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';

import { type FlatPageLayoutFilterBinding } from './flat-page-layout-filter-binding.type';

export type FlatPageLayoutFilterBindingMaps =
  FlatEntityMaps<FlatPageLayoutFilterBinding> & {
    bindingUniversalIdentifiersByFilterId: Partial<Record<string, string[]>>;
  };
