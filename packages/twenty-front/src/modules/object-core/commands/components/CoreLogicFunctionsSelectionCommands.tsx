import { CoreLogicFunctionTestCommand } from '@/object-core/commands/components/CoreLogicFunctionTestCommand';
import { CoreLogicFunctionsDeleteCommand } from '@/object-core/commands/components/CoreLogicFunctionsDeleteCommand';
import { useCoreLogicFunctionsSelectionCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsSelectionCommands';

export const CoreLogicFunctionsSelectionCommands = () => {
  const {
    selectedCoreLogicFunctionIds,
    testCommandLabel,
    shouldDisplayTestCommand,
    deleteCommandLabel,
    shouldDisplayDeleteCommand,
  } = useCoreLogicFunctionsSelectionCommands();

  return (
    <>
      {shouldDisplayTestCommand && (
        <CoreLogicFunctionTestCommand
          logicFunctionId={selectedCoreLogicFunctionIds[0]}
          label={testCommandLabel}
        />
      )}
      {shouldDisplayDeleteCommand && (
        <CoreLogicFunctionsDeleteCommand label={deleteCommandLabel} />
      )}
    </>
  );
};
