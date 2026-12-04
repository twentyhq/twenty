import { Parser } from 'expr-eval-fork';
import { CONDITIONAL_EVALUATION_FUNCTIONS } from 'twenty-shared/conditional-evaluation';

// Kept apart from the call: the parser honours `array`, which its published types leave out
const LEGACY_PARSER_OPTIONS = {
  allowMemberAccess: true,
  operators: {
    comparison: true,
    logical: true,
    subtract: true,
    add: false,
    multiply: false,
    divide: false,
    remainder: false,
    power: false,
    factorial: false,
    concatenate: false,
    conditional: false,
    in: false,
    length: false,
    assignment: false,
    fndef: false,
    array: false,
    random: false,
    min: false,
    max: false,
    sin: false,
    cos: false,
    tan: false,
    asin: false,
    acos: false,
    atan: false,
    sinh: false,
    cosh: false,
    tanh: false,
    asinh: false,
    acosh: false,
    atanh: false,
    sqrt: false,
    cbrt: false,
    log: false,
    log2: false,
    ln: false,
    lg: false,
    log10: false,
    expm1: false,
    log1p: false,
    abs: false,
    ceil: false,
    floor: false,
    round: false,
    trunc: false,
    exp: false,
    sign: false,
  },
};

// The parser visibility rules were read with in 2.63; unlike the formula parser, it reads length or round as names
export const LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_PARSER = new Parser(
  LEGACY_PARSER_OPTIONS,
);

LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_PARSER.consts = {
  true: true,
  false: false,
};

LEGACY_CONDITIONAL_AVAILABILITY_EXPRESSION_PARSER.functions = {
  ...CONDITIONAL_EVALUATION_FUNCTIONS,
};
