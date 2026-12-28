// Arguments reach a function unchecked, as they do for the functions of the language itself
export type ExpressionExtraFunctions = Record<
  string,
  (...functionArguments: never[]) => unknown
>;
