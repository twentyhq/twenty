import { Module } from '@nestjs/common';

import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import { NavigationMenuItemModule } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.module';
import { CreateNavigationMenuItemTool } from 'src/engine/metadata-modules/navigation-menu-item/tools/create-navigation-menu-item.tool';
import { DeleteNavigationMenuItemTool } from 'src/engine/metadata-modules/navigation-menu-item/tools/delete-navigation-menu-item.tool';
import { ListNavigationMenuItemsTool } from 'src/engine/metadata-modules/navigation-menu-item/tools/list-navigation-menu-items.tool';
import { UpdateNavigationMenuItemTool } from 'src/engine/metadata-modules/navigation-menu-item/tools/update-navigation-menu-item.tool';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';

@Module({
  imports: [NavigationMenuItemModule, WorkspaceCacheModule],
  providers: [
    MetadataReferenceResolverService,
    ListNavigationMenuItemsTool,
    CreateNavigationMenuItemTool,
    UpdateNavigationMenuItemTool,
    DeleteNavigationMenuItemTool,
  ],
})
export class NavigationMenuItemToolsModule {}
