import { Injectable, Logger } from '@nestjs/common';

import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';

@Injectable()
export class PageLayoutOrphanedViewCleanupService {
  private readonly logger = new Logger(
    PageLayoutOrphanedViewCleanupService.name,
  );

  constructor(private readonly viewService: ViewService) {}

  async destroyOrphanedFieldsWidgetViews({
    viewIds,
    workspaceId,
  }: {
    viewIds: string[];
    workspaceId: string;
  }): Promise<void> {
    for (const viewId of viewIds) {
      try {
        await this.viewService.destroyOne({
          destroyViewInput: { id: viewId },
          workspaceId,
          authContext: undefined,
        });
      } catch (error) {
        this.logger.warn(
          `Failed to destroy orphaned Fields widget view ${viewId}: ${error}`,
        );
      }
    }
  }
}
