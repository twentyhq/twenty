const UPPER_SNAKE_CASE_REGEX = /^(?!.*__)[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$/;

export const isUpperSnakeCase = (value: string) =>
  UPPER_SNAKE_CASE_REGEX.test(value);
