import { ArgsType, Field, InputType, Int } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { FileFolder } from 'twenty-shared/types';

import { MAX_APPLICATION_FILE_UPLOAD_BATCH_SIZE } from 'src/engine/core-modules/application/application-development/constants/application-development.constants';

@InputType()
export class ApplicationFileUploadRequestInput {
  @Field(() => FileFolder)
  fileFolder: FileFolder;

  @Field(() => String)
  filePath: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  size: number;

  @Field(() => String, {
    nullable: true,
    description:
      'Hex SHA-256 of the content. When set, the upload request must send it base64-encoded in an x-amz-checksum-sha256 header.',
  })
  @IsOptional()
  sha256?: string;
}

@ArgsType()
export class CreateApplicationFileUploadsInput {
  @Field(() => String)
  @IsNotEmpty()
  applicationUniversalIdentifier: string;

  @Field(() => [ApplicationFileUploadRequestInput])
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_APPLICATION_FILE_UPLOAD_BATCH_SIZE)
  @ValidateNested({ each: true })
  @Type(() => ApplicationFileUploadRequestInput)
  files: ApplicationFileUploadRequestInput[];
}
