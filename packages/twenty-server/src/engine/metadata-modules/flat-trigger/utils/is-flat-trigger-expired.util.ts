import { isDefined } from 'twenty-shared/utils';

import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

export const isFlatTriggerExpired = ({
  expiresAt,
}: Pick<FlatTrigger, 'expiresAt'>): boolean =>
  isDefined(expiresAt) && Date.parse(expiresAt) <= Date.now();
