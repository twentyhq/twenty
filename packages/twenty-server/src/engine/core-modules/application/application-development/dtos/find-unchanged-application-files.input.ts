import { ArgsType, Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsHash,
  IsNotEmpty,
  ValidateNested,
} from 'class-validator';
import { FileFolder } from 'twenty-shared/types';

import { MAX_APPLICATION_FILE_UPLOAD_BATCH_SIZE } from 'src/engine/core-modules/application/application-development/constants/application-development.constants';

@InputType()
export class ApplicationFileChecksumInput {
  @Field(() => FileFolder)
  fileFolder: FileFolder;

  @Field(() => String)
  filePath: string;

  @Field(() => String)
  @IsHash('sha256')
  sha256: string;
}

@ArgsType()
export class FindUnchangedApplicationFilesInput {
  @Field(() => String)
  @IsNotEmpty()
  applicationUniversalIdentifier: string;

  @Field(() => [ApplicationFileChecksumInput])
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_APPLICATION_FILE_UPLOAD_BATCH_SIZE)
  @ValidateNested({ each: true })
  @Type(() => ApplicationFileChecksumInput)
  files: ApplicationFileChecksumInput[];
}
