import { type TriggerType } from 'twenty-shared/application';

import { type TriggerEntity } from 'src/engine/metadata-modules/trigger/entities/trigger.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatTrigger<
  TTriggerType extends TriggerType = TriggerType,
> = UniversalFlatEntityFrom<TriggerEntity<TTriggerType>, 'trigger'>;
