import { type MessageDescriptor } from '@lingui/core';

import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const buildPageLayoutFilterBindingValidationError = (
  userFriendlyMessage: MessageDescriptor,
): FlatEntityValidationError => ({
  code: 'INVALID_PAGE_LAYOUT_FILTER_BINDING_DATA',
  message:
    userFriendlyMessage.message ??
    userFriendlyMessage.id ??
    'Invalid filter binding',
  userFriendlyMessage,
});
