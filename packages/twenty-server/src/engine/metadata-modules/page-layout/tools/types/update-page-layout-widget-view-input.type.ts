import { type z } from 'zod';

import { type updatePageLayoutWidgetViewInputSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';

export type UpdatePageLayoutWidgetViewInput = z.infer<
  typeof updatePageLayoutWidgetViewInputSchema
>;
