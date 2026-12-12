import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import { IsNotEmpty, ValidateNested } from 'class-validator';
import { GraphQLJSON } from 'graphql-type-json';

import { LineChartConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/line-chart-configuration.dto';
import { ChartDataInput } from 'src/modules/dashboard/chart-data/dtos/inputs/chart-data.input';

@InputType()
export class LineChartDataInput extends ChartDataInput {
  @Field(() => GraphQLJSON)
  @ValidateNested()
  @Type(() => LineChartConfigurationDTO)
  @IsNotEmpty()
  configuration: LineChartConfigurationDTO;
}
