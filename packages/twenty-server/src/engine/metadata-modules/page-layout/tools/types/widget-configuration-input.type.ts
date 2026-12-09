import { type z } from 'zod';

import { type addWidgetConfigurationSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';

export type WidgetConfigurationInput = z.infer<
  typeof addWidgetConfigurationSchema
>;
