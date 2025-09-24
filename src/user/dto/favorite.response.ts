import { ObjectType, Field, ID } from '@nestjs/graphql';
import { UserResponse } from './user-response.dto';
import { RecipeResponse } from './recipe.response';

@ObjectType()
export class FavoriteResponse {
  @Field(() => ID)
  id: string;

  @Field(() => UserResponse)
  user: UserResponse;

  @Field(() => RecipeResponse)
  recipe: RecipeResponse;

  @Field()
  createdAt: Date;
}
