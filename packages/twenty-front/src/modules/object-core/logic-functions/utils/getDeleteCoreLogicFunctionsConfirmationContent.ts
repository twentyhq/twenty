import { t } from '@lingui/core/macro';

export const getDeleteCoreLogicFunctionsConfirmationContent = (
  numberOfCoreLogicFunctions: number,
) =>
  numberOfCoreLogicFunctions === 1
    ? {
        title: t`Delete function?`,
        subtitle: t`This permanently deletes this function. Anything that calls it will stop working. This action cannot be undone.`,
        confirmButtonText: t`Delete function`,
      }
    : {
        title: t`Delete ${numberOfCoreLogicFunctions} functions?`,
        subtitle: t`This permanently deletes these ${numberOfCoreLogicFunctions} functions. Anything that calls them will stop working. This action cannot be undone.`,
        confirmButtonText: t`Delete functions`,
      };
