import { isNonEmptyString } from '@sniptt/guards';
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

// Config variables are optional, so a missing one is never validated: the check runs on the one that is set.
export const IsSetAlongWith = (
  property: string,
  validationOptions?: ValidationOptions,
) => {
  return (object: object, propertyName: string) => {
    registerDecorator({
      name: 'isSetAlongWith',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [property],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          return (
            !isNonEmptyString(value) ||
            isNonEmptyString(Reflect.get(args.object, property))
          );
        },
        defaultMessage(args: ValidationArguments) {
          return `"${args.property}" is set but "${property}" is not, set both or neither`;
        },
      },
    });
  };
};
