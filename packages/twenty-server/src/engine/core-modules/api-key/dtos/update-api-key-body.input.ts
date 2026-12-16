import { OmitType } from '@nestjs/graphql';

import { UpdateApiKeyInput } from 'src/engine/core-modules/api-key/dtos/update-api-key.input';

export class UpdateApiKeyBodyInput extends OmitType(UpdateApiKeyInput, [
  'id',
] as const) {}
