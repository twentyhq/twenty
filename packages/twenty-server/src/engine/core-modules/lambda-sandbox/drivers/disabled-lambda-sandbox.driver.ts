import {
  LambdaSandboxException,
  LambdaSandboxExceptionCode,
} from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { type LambdaSandboxDriver } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-driver.type';

export class DisabledLambdaSandboxDriver implements LambdaSandboxDriver {
  canEnforce(): boolean {
    return false;
  }

  async invoke(): Promise<unknown> {
    throw new LambdaSandboxException(
      'Lambda sandboxes are disabled. Set LOGIC_FUNCTION_TYPE to LOCAL or LAMBDA to enable them.',
      LambdaSandboxExceptionCode.EGRESS_NOT_ENFORCEABLE,
    );
  }
}
