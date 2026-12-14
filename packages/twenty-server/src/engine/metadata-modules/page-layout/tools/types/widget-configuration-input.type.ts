import { type z } from 'zod';

import { type createWidgetConfigurationSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';

export type WidgetConfigurationInput = z.infer<
  typeof createWidgetConfigurationSchema
>;
