import { type TriggerType } from 'twenty-shared/application';

import { type FlatEntityFrom } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { type TriggerEntity } from 'src/engine/metadata-modules/trigger/entities/trigger.entity';

export type FlatTrigger<TTriggerType extends TriggerType = TriggerType> =
  FlatEntityFrom<TriggerEntity<TTriggerType>, 'trigger'>;
