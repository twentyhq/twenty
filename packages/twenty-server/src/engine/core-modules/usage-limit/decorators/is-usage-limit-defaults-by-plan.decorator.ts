import { isNull, isNumber } from '@sniptt/guards';
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { isPlainObject } from 'twenty-shared/utils';

const isLimitValue = (value: unknown): boolean =>
  isNull(value) || (isNumber(value) && value >= 0);

@ValidatorConstraint({ async: false })
export class IsUsageLimitDefaultsByPlanValidator implements ValidatorConstraintInterface {
  validate(usageLimitDefaultsByPlan: unknown) {
    return (
      isPlainObject(usageLimitDefaultsByPlan) &&
      Object.values(usageLimitDefaultsByPlan).every(
        (planUsageLimitDefaults) =>
          isPlainObject(planUsageLimitDefaults) &&
          Object.values(planUsageLimitDefaults).every(isLimitValue),
      )
    );
  }

  defaultMessage(args: ValidationArguments) {
    return `${args.property} must map plan keys to limit values, each a positive number, 0 or null`;
  }
}

export const IsUsageLimitDefaultsByPlan =
  (validationOptions?: ValidationOptions) =>
  (object: object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: IsUsageLimitDefaultsByPlanValidator,
    });
  };
