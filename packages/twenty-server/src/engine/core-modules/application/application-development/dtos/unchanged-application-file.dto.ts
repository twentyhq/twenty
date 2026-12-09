import { Field, ObjectType } from '@nestjs/graphql';

import { FileFolder } from 'twenty-shared/types';

@ObjectType('UnchangedApplicationFile')
export class UnchangedApplicationFileDTO {
  @Field(() => FileFolder)
  fileFolder: FileFolder;

  @Field()
  filePath: string;
}
