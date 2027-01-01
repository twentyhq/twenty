import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export type PrivateUniversalIdentifiersByMetadataName = Record<
  // Tabs and filters are those of private pages, to find the widgets and filter bindings
  PrivatableMetadataName | 'pageLayoutTab' | 'pageLayoutFilter',
  Set<string>
>;
