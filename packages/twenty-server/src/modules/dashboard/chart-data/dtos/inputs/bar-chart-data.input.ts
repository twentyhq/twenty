import { Field, InputType } from '@nestjs/graphql';

import { Type } from 'class-transformer';
import { IsNotEmpty, ValidateNested } from 'class-validator';
import { GraphQLJSON } from 'graphql-type-json';

import { BarChartConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/bar-chart-configuration.dto';
import { ChartDataInput } from 'src/modules/dashboard/chart-data/dtos/inputs/chart-data.input';

@InputType()
export class BarChartDataInput extends ChartDataInput {
  @Field(() => GraphQLJSON)
  @ValidateNested()
  @Type(() => BarChartConfigurationDTO)
  @IsNotEmpty()
  configuration: BarChartConfigurationDTO;
}
