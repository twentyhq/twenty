import { parseLogicFunctionExternalDependencies } from '@/application/utils/parseLogicFunctionExternalDependencies';

describe('parseLogicFunctionExternalDependencies', () => {
  it('should leave an undeclared list undefined', () => {
    expect(parseLogicFunctionExternalDependencies(undefined)).toEqual({
      errors: [],
    });
  });

  it('should keep an empty list as an explicit declaration', () => {
    expect(parseLogicFunctionExternalDependencies([])).toEqual({
      dependencies: [],
      errors: [],
    });
  });

  it('should sort the declared package names', () => {
    expect(
      parseLogicFunctionExternalDependencies(['sharp', '@img/sharp-linux-x64']),
    ).toEqual({
      dependencies: ['@img/sharp-linux-x64', 'sharp'],
      errors: [],
    });
  });

  it('should reject a value that is not an array', () => {
    expect(parseLogicFunctionExternalDependencies('sharp').errors).toEqual([
      '"logicFunctionExternalDependencies" in package.json must be an array of package names',
    ]);
  });

  it('should reject null instead of treating it as an absent declaration', () => {
    expect(parseLogicFunctionExternalDependencies(null).errors).toEqual([
      '"logicFunctionExternalDependencies" in package.json must be an array of package names',
    ]);
  });

  it.each([[42], ['sharp/lib'], ['../sharp'], ['Sharp'], ['']])(
    'should reject %p as a package name',
    (dependency) => {
      expect(
        parseLogicFunctionExternalDependencies([dependency]).errors,
      ).toHaveLength(1);
    },
  );

  it('should reject packages provided by Twenty', () => {
    expect(
      parseLogicFunctionExternalDependencies(['twenty-client-sdk']).errors,
    ).toEqual([
      'Logic function external dependency "twenty-client-sdk" is provided by Twenty and cannot be declared',
    ]);
  });

  it('should reject a package declared twice', () => {
    expect(
      parseLogicFunctionExternalDependencies(['sharp', 'sharp']).errors,
    ).toEqual(['Logic function external dependency "sharp" is declared twice']);
  });
});
