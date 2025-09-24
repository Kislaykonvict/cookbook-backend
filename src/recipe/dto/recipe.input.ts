// src/recipe/dto/recipe.input.ts
import { InputType, Field, Float, Int, PartialType } from '@nestjs/graphql';

@InputType()
export class RecipeIngredientInput {
  @Field({ nullable: true })
  id?: string;

  @Field()
  name: string;

  @Field(() => Float, { nullable: true })
  quantity?: number;

  @Field({ nullable: true })
  unit?: string;

  @Field({ nullable: true })
  note?: string;
}

@InputType()
export class InstructionInput {
  @Field({ nullable: true })
  id?: string;

  @Field()
  description: string;

  @Field(() => Int)
  step: number;
}

@InputType()
export class CreateRecipeInput {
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

  @Field(() => [RecipeIngredientInput])
  ingredients: RecipeIngredientInput[];

  @Field(() => [InstructionInput])
  instructions: InstructionInput[];

  @Field(() => [String], { nullable: true })
  tagNames?: string[];

  @Field({ defaultValue: true })
  isPublic: boolean;
}

@InputType()
export class UpdateRecipeInput extends PartialType(CreateRecipeInput) {
  @Field()
  id: string;
}

@InputType()
export class RateRecipeInput {
  @Field()
  recipeId: string;

  @Field(() => Int)
  score: number;  // Changed from 'value' to 'score'

  @Field({ nullable: true })
  review?: string;
}

@InputType()
export class CommentInput {
  @Field()
  recipeId: string;

  @Field()
  content: string;
}

@InputType()
export class UpdateCommentInput {
  @Field()
  id: string;

  @Field()
  content: string;
}

@InputType()
export class RecipeFilterInput {
  @Field({ nullable: true })
  search?: string;

  @Field(() => [String], { nullable: true })
  ingredientIds?: string[];

  @Field(() => [String], { nullable: true })
  tagIds?: string[];

  @Field({ nullable: true })
  authorId?: string;

  @Field({ nullable: true })
  minRating?: number;

  @Field({ nullable: true })
  isPublic?: boolean;

  @Field({ nullable: true })
  orderBy?: string;

  @Field({ nullable: true })
  orderDirection?: 'asc' | 'desc';
}

@InputType()
export class PaginationInput {
  @Field(() => Int, { defaultValue: 1 })
  page: number;

  @Field(() => Int, { defaultValue: 10 })
  pageSize: number;
}