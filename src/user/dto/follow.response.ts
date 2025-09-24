import { ObjectType, Field, ID } from '@nestjs/graphql';
import { UserResponse } from './user-response.dto';

@ObjectType()
export class FollowResponse {
  @Field(() => ID)
  id: string;

  @Field(() => UserResponse)
  follower: UserResponse;

  @Field(() => UserResponse)
  following: UserResponse;

  @Field()
  createdAt: Date;
}
