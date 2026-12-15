import { registerEnumType } from '@nestjs/graphql';
import { FieldDisplayMode } from 'twenty-shared/types';

export { FieldDisplayMode };

registerEnumType(FieldDisplayMode, {
  name: 'FieldDisplayMode',
  description: 'Display mode for field configuration widgets',
});
