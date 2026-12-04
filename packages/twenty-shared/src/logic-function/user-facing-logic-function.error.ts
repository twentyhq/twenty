export const USER_FACING_LOGIC_FUNCTION_ERROR_NAME =
  'UserFacingLogicFunctionError';

// Its message is shown to the end user as is, so it must be readable and leak nothing
export class UserFacingLogicFunctionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = USER_FACING_LOGIC_FUNCTION_ERROR_NAME;
  }
}
