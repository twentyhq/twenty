import { type MessageDescriptor } from '@lingui/core';

import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

const ERROR_CODE = 'INVALID_PAGE_LAYOUT_FILTER_BINDING_DATA';

export const buildPageLayoutFilterBindingValidationError = (
  userFriendlyMessage: MessageDescriptor,
): FlatEntityValidationError => ({
  code: ERROR_CODE,
  message: userFriendlyMessage.message ?? userFriendlyMessage.id ?? ERROR_CODE,
  userFriendlyMessage,
});
