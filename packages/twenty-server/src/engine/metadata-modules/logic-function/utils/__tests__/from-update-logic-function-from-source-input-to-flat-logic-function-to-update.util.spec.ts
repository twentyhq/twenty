import { LogicFunctionExecutionMode } from 'src/engine/metadata-modules/logic-function/logic-function.entity';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { fromUpdateLogicFunctionFromSourceInputToFlatLogicFunctionToUpdate } from 'src/engine/metadata-modules/logic-function/utils/from-update-logic-function-from-source-input-to-flat-logic-function-to-update.util';

describe('fromUpdateLogicFunctionFromSourceInputToFlatLogicFunctionToUpdate', () => {
  const existingFlatLogicFunction = {
    id: 'logic-function-id',
    name: 'My Function',
    executionMode: LogicFunctionExecutionMode.PREBUILT,
    isBuildUpToDate: true,
  } as FlatLogicFunction;

  it('moves a PREBUILT function to LIVE when its source changes', () => {
    expect(
      fromUpdateLogicFunctionFromSourceInputToFlatLogicFunctionToUpdate({
        updateLogicFunctionFromSourceInput: {
          id: 'logic-function-id',
          update: { sourceHandlerCode: 'export const main = () => 1;' },
        },
        existingFlatLogicFunction,
      }),
    ).toMatchObject({
      executionMode: LogicFunctionExecutionMode.LIVE,
      isBuildUpToDate: false,
    });
  });

  it('keeps a PREBUILT function PREBUILT when its source does not change', () => {
    expect(
      fromUpdateLogicFunctionFromSourceInputToFlatLogicFunctionToUpdate({
        updateLogicFunctionFromSourceInput: {
          id: 'logic-function-id',
          update: { name: 'Renamed' },
        },
        existingFlatLogicFunction,
      }),
    ).toMatchObject({
      name: 'Renamed',
      executionMode: LogicFunctionExecutionMode.PREBUILT,
      isBuildUpToDate: true,
    });
  });
});
