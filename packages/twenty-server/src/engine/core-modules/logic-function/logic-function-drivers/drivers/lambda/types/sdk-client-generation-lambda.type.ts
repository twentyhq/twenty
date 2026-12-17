import { type LambdaFunctionErrorCode } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/types/lambda-function-error-code.type';
import { type SdkClientArchiveContent } from 'src/engine/core-modules/sdk-client/types/sdk-client-archive-content.type';

export type SdkClientGenerationLambdaPayload = {
  gzippedSchema: string;
  content: SdkClientArchiveContent;
};

export type SdkClientGenerationLambdaErrorCode =
  | 'GENERATION_FAILED'
  | 'ARCHIVE_TOO_LARGE';

export type SdkClientGenerationLambdaResult =
  | { success: true; archive: string }
  | { success: false; errorCode: SdkClientGenerationLambdaErrorCode };

export type SdkClientGenerationLambdaFailureCode =
  | SdkClientGenerationLambdaErrorCode
  | LambdaFunctionErrorCode
  | 'SCHEMA_TOO_LARGE'
  | 'INVOKE_FAILED'
  | 'INVALID_RESPONSE';
