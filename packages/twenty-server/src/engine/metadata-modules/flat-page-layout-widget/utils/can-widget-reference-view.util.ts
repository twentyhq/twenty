import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';

export const canWidgetReferenceView = (view: UniversalFlatView): boolean =>
  !resolveEffectiveUniversalFlatEntityProperty({
    metadataName: 'view',
    universalFlatEntity: view,
    property: 'isPrivate',
  });
