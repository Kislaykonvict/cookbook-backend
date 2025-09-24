// src/recipe/recipe.resolver.ts
import { 
  Resolver, 
  Query, 
  Mutation, 
  Args, 
  Int,
  ResolveField, 
  Parent, 
  Float
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { RecipeService } from './recipe.service';
import { 
  CreateRecipeInput, 
  UpdateRecipeInput,
  RateRecipeInput,
  CommentInput,
  UpdateCommentInput,
  RecipeFilterInput,
  PaginationInput,
} from './dto/recipe.input';

import { RecipeResponse, PaginatedRecipes, RecipeRatingResponse, CommentResponse } from './dto/recipe-response.dto';
import { JwtAuthGuard } from 'src/utils/jwt/jwt-auth.guard';
import { CurrentUser } from 'src/utils/jwt/current-user.decorator';
import * as client from '@prisma/client';

@Resolver(() => RecipeResponse)
export class RecipeResolver {
  constructor(private readonly recipeService: RecipeService) {}

  // Recipe CRUD
  @UseGuards(JwtAuthGuard)
  @Mutation(() => RecipeResponse)
  createRecipe(
    @CurrentUser() user: client.User,
    @Args('input') input: CreateRecipeInput,
  ) {
    return this.recipeService.create(user.id, input);
  }

  @Query(() => RecipeResponse, { name: 'recipe' })
  getRecipe(
    @Args('id') id: string,
    @CurrentUser() user?: client.User,
  ) {
    return this.recipeService.findOne(id, user?.id);
  }

  @Query(() => PaginatedRecipes, { name: 'recipes' })
  getRecipes(
    @Args('filter', { nullable: true }) filter?: RecipeFilterInput,
    @Args('pagination', { nullable: true }) pagination?: PaginationInput,
    @CurrentUser() user?: client.User,
  ) {
    return this.recipeService.findAll(filter || {}, pagination || { page: 1, pageSize: 10 }, user?.id);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => RecipeResponse)
  updateRecipe(
    @CurrentUser() user: client.User,
    @Args('input') input: UpdateRecipeInput,
  ) {
    return this.recipeService.update(user.id, input);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async removeRecipe(
    @CurrentUser() user: client.User,
    @Args('id') id: string,
  ) {
    await this.recipeService.remove(user.id, id);
    return true;
  }

  // Rating mutations
  @UseGuards(JwtAuthGuard)
  @Mutation(() => RecipeRatingResponse)
  rateRecipe(
    @CurrentUser() user: client.User,
    @Args('input') input: RateRecipeInput,
  ) {
    return this.recipeService.rateRecipe(user.id, input);
  }

  @Query(() => RecipeRatingResponse, { nullable: true })
  async getUserRating(
    @Args('recipeId') recipeId: string,
    @CurrentUser() user: client.User,
  ) {
    if (!user) return null;
    return this.recipeService.getUserRating(user.id, recipeId);
  }

  // Comment mutations
  @UseGuards(JwtAuthGuard)
  @Mutation(() => CommentResponse)
  addComment(
    @CurrentUser() user: client.User,
    @Args('input') input: CommentInput,
  ) {
    return this.recipeService.addComment(user.id, input);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => CommentResponse)
  updateComment(
    @CurrentUser() user: client.User,
    @Args('input') input: UpdateCommentInput,
  ) {
    return this.recipeService.updateComment(user.id, input);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async removeComment(
    @CurrentUser() user: client.User,
    @Args('id') id: string,
  ) {
    await this.recipeService.removeComment(user.id, id);
    return true;
  }

  @Query(() => [CommentResponse], { name: 'recipeComments' })
  getRecipeComments(@Args('recipeId') recipeId: string) {
    return this.recipeService.getRecipeComments(recipeId);
  }

  // Complex queries
  @Query(() => [RecipeResponse], { name: 'popularRecipes' })
  getPopularRecipes(
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ) {
    return this.recipeService.getPopularRecipes(limit);
  }

  @Query(() => [RecipeResponse], { name: 'recipesByIngredients' })
  searchRecipesByIngredients(
    @Args('ingredients', { type: () => [String] }) ingredients: string[],
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ) {
    return this.recipeService.searchRecipesByIngredients(ingredients, limit);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [RecipeResponse], { name: 'userFeed' })
  getUserFeed(
    @CurrentUser() user: client.User,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ) {
    return this.recipeService.getUserFeed(user.id, limit);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [RecipeResponse], { name: 'recommendedRecipes' })
  getRecommendedRecipes(
    @CurrentUser() user: client.User,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ) {
    return this.recipeService.getRecommendedRecipes(user.id, limit);
  }

  // Resolve fields
  @ResolveField('averageRating', () => Float, { nullable: true })
  async getAverageRating(@Parent() recipe: any) {
    if (recipe.averageRating !== undefined) {
      return recipe.averageRating;
    }
    const ratings = await this.recipeService.getRecipeRatings(recipe.id);
    return ratings.length > 0 
      ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length 
      : null;
  }

  @ResolveField('ratingCount', () => Int)
  async getRatingCount(@Parent() recipe: any) {
    if (recipe.ratingCount !== undefined) {
      return recipe.ratingCount;
    }
    const ratings = await this.recipeService.getRecipeRatings(recipe.id);
    return ratings.length;
  }

  @ResolveField('favoriteCount', () => Int)
  async getFavoriteCount(@Parent() recipe: any) {
    if (recipe.favoriteCount !== undefined) {
      return recipe.favoriteCount;
    }
    return this.recipeService.getFavoriteCount(recipe.id);
  }
}