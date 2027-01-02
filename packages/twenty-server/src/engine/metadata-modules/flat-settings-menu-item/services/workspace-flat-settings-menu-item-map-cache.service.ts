import { Injectable } from '@nestjs/common';

import { MetadataFlatEntityMapsCacheProvider } from 'src/engine/workspace-cache/interfaces/metadata-flat-entity-maps-cache-provider.service';

import { type FlatSettingsMenuItemMaps } from 'src/engine/metadata-modules/flat-settings-menu-item/types/flat-settings-menu-item-maps.type';
import { computeFlatEntityMapsFromRows } from 'src/engine/metadata-modules/flat-entity/utils/compute-flat-entity-maps-from-rows.util';
import { WorkspaceCache } from 'src/engine/workspace-cache/decorators/workspace-cache.decorator';
import { type WorkspaceCacheProviderContext } from 'src/engine/workspace-cache/types/workspace-cache-provider-context.type';

const FLAT_SETTINGS_MENU_ITEM_ROWS_REQUIREMENT = {
  settingsMenuItem: true,
  application: ['id', 'universalIdentifier'],
  frontComponent: ['id', 'universalIdentifier'],
} as const;

@Injectable()
@WorkspaceCache('flatSettingsMenuItemMaps', { packingPonderation: 1 })
export class WorkspaceFlatSettingsMenuItemMapCacheService extends MetadataFlatEntityMapsCacheProvider<'settingsMenuItem'> {
  override readonly rowsRequirement = FLAT_SETTINGS_MENU_ITEM_ROWS_REQUIREMENT;

  computeForCache({
    rows,
  }: WorkspaceCacheProviderContext<
    typeof FLAT_SETTINGS_MENU_ITEM_ROWS_REQUIREMENT
  >): FlatSettingsMenuItemMaps {
    return computeFlatEntityMapsFromRows({
      metadataName: 'settingsMenuItem',
      rows,
    });
  }
}
