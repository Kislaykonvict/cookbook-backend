// src/recipe/dto/recipe-response.dto.ts
import { Field, ObjectType, ID, Float, Int } from '@nestjs/graphql';
import { UserResponse } from '../../user/dto/user-response.dto';

@ObjectType()
export class RecipeIngredientResponse {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;

  @Field(() => Float, { nullable: true })
  quantity?: number;

  @Field({ nullable: true })
  unit?: string;

  @Field({ nullable: true })
  note?: string;
}

@ObjectType()
export class InstructionResponse {
  @Field(() => ID)
  id: string;

  @Field()
  description: string;

  @Field(() => Int)
  step: number;
}

@ObjectType()
export class CommentResponse {
  @Field(() => ID)
  id: string;

  @Field()
  content: string;

  @Field(() => UserResponse)
  author: UserResponse;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class RecipeResponse {
  @Field(() => ID)
  id: string;

  @Field()
  title: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Int, { nullable: true })
  prepTime?: number;

  @Field(() => Int, { nullable: true })
  cookTime?: number;

  @Field(() => Int, { nullable: true })
  servings?: number;

  @Field(() => [RecipeImageResponse], { nullable: true })
  images?: RecipeImageResponse[];

  @Field(() => [TagResponse], { nullable: true })
  tags?: TagResponse[];

  @Field(() => [RecipeIngredientResponse])
  ingredients: RecipeIngredientResponse[];

  @Field(() => [InstructionResponse])
  instructions: InstructionResponse[];

  @Field(() => [CommentResponse], { nullable: true })
  comments: CommentResponse[];

  @Field(() => Float, { nullable: true })
  averageRating?: number;

  @Field(() => Int)
  ratingCount: number;

  @Field(() => Int)
  favoriteCount: number;

  @Field(() => UserResponse)
  author: UserResponse;

  @Field()
  isPublic: boolean;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class RecipeImageResponse {
  @Field(() => ID)
  id: string;

  @Field()
  url: string;

  @Field(() => Int)
  order: number;
}

@ObjectType()
export class TagResponse {
  @Field(() => ID)
  id: string;

  @Field()
  name: string;
}

// Add these DTOs as well
@ObjectType()
export class PaginatedRecipes {
  @Field(() => [RecipeResponse])
  items: RecipeResponse[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}

@ObjectType()
export class RecipeRatingResponse {
  @Field(() => ID)
  id: string;

  @Field(() => Int)
  value: number;

  @Field(() => UserResponse)
  user: UserResponse;

  @Field()
  createdAt: Date;
}