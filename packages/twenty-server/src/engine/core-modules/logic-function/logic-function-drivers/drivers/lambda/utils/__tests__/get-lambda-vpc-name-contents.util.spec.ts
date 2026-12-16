import { getLambdaVpcNameContents } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-vpc-name-contents.util';

describe('getLambdaVpcNameContents', () => {
  it('adds nothing outside a VPC, so existing names stay the same', () => {
    expect(getLambdaVpcNameContents(undefined)).toEqual([]);
  });

  it('ignores the order of the ids', () => {
    expect(
      getLambdaVpcNameContents({
        subnetIds: ['subnet-0b2', 'subnet-0a1'],
        securityGroupIds: ['sg-0c3'],
      }),
    ).toEqual(
      getLambdaVpcNameContents({
        subnetIds: ['subnet-0a1', 'subnet-0b2'],
        securityGroupIds: ['sg-0c3'],
      }),
    );
  });

  it('differs between two VPC placements', () => {
    expect(
      getLambdaVpcNameContents({
        subnetIds: ['subnet-0a1'],
        securityGroupIds: ['sg-0c3'],
      }),
    ).not.toEqual(
      getLambdaVpcNameContents({
        subnetIds: ['subnet-0a1'],
        securityGroupIds: ['sg-0d4'],
      }),
    );
  });
});
