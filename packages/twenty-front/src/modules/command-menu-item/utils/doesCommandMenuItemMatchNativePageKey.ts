import { type NativePageKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type CommandMenuItemFieldsFragment } from '~/generated-metadata/graphql';

export const doesCommandMenuItemMatchNativePageKey =
  (nativePageKey: NativePageKey | null) =>
  (item: Pick<CommandMenuItemFieldsFragment, 'availabilityNativePageKey'>) =>
    !isDefined(item.availabilityNativePageKey) ||
    item.availabilityNativePageKey === nativePageKey;
