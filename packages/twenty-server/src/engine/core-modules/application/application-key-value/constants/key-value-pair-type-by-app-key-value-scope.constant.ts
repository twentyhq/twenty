import { AppKeyValueScope } from 'src/engine/core-modules/application/application-key-value/enums/app-key-value-scope.enum';
import { KeyValuePairType } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';

export const KEY_VALUE_PAIR_TYPE_BY_APP_KEY_VALUE_SCOPE = {
  [AppKeyValueScope.WORKSPACE]: KeyValuePairType.APPLICATION_VARIABLE,
  [AppKeyValueScope.WORKSPACE_PROTECTED]:
    KeyValuePairType.APPLICATION_PROTECTED_VARIABLE,
  [AppKeyValueScope.SERVER]: KeyValuePairType.APPLICATION_VARIABLE,
} as const satisfies Record<AppKeyValueScope, KeyValuePairType>;
