import { ObjectType, Field, ID } from '@nestjs/graphql';

@ObjectType()
export class RecipeResponse {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field({ nullable: true })
  description?: string;

  @Field({ nullable: true })
  cuisine?: string;

  @Field({ nullable: true })
  difficulty?: string;

  @Field({ nullable: true })
  prepTime?: number;

  @Field({ nullable: true })
  cookTime?: number;

  @Field({ nullable: true })
  servings?: number;

  @Field()
  isPublic: boolean;

  @Field({ nullable: true })
  publishedAt?: Date;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}
