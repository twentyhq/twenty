import { HTTPMethod } from 'twenty-shared/types';
import {
  type IconComponent,
  IconHttpDelete,
  IconHttpGet,
  IconHttpPatch,
  IconHttpPost,
  IconHttpPut,
} from 'twenty-ui/icon';

export const TRIGGER_HTTP_METHOD_ICONS: Record<`${HTTPMethod}`, IconComponent> =
  {
    [HTTPMethod.GET]: IconHttpGet,
    [HTTPMethod.POST]: IconHttpPost,
    [HTTPMethod.PUT]: IconHttpPut,
    [HTTPMethod.PATCH]: IconHttpPatch,
    [HTTPMethod.DELETE]: IconHttpDelete,
  };
