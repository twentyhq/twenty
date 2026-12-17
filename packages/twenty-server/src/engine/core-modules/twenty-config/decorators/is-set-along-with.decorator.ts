import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';

const isSet = (value: unknown): boolean =>
  isNonEmptyString(value) || isNonEmptyArray(value);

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
          return !isSet(value) || isSet(Reflect.get(args.object, property));
        },
        defaultMessage(args: ValidationArguments) {
          return `"${args.property}" is set but "${property}" is not, set both or neither`;
        },
      },
    });
  };
};
