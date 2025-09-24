// src/user/user.resolver.ts
import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateProfileInput } from '../user/dto/update-user.input';
import { UserResponse } from './dto/user-response.dto';
import { JwtAuthGuard } from '../utils/jwt/jwt-auth.guard';
import { CurrentUser } from '../utils/jwt/current-user.decorator';
// import { User } from '@prisma/client';
import * as client from '@prisma/client';

@Resolver(() => UserResponse)
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @UseGuards(JwtAuthGuard)
  @Mutation(() => UserResponse)
  async updateProfile(
    @CurrentUser() user: client.User,
    @Args('input', { type: () => UpdateProfileInput }) input: any,
  ) { 
    return this.userService.updateProfile(user.id, input);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async followUser(
    @CurrentUser() user: client.User,
    @Args('userId') userId: string,
  ) {
    await this.userService.followUser(user.id, userId);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async unfollowUser(
    @CurrentUser() user: client.User,
    @Args('userId') userId: string,
  ) {
    await this.userService.unfollowUser(user.id, userId);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [UserResponse])
  myFollowers(@CurrentUser() user: client.User) {
    return this.userService.getFollowers(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [UserResponse])
  myFollowing(@CurrentUser() user: client.User) {
    return this.userService.getFollowing(user.id);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [UserResponse])
  userFollowers(@Args('userId') userId: string) {
    return this.userService.getFollowers(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [UserResponse])
  userFollowing(@Args('userId') userId: string) {
    return this.userService.getFollowing(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async saveRecipe(
    @CurrentUser() user: client.User,
    @Args('recipeId') recipeId: string,
  ) {
    await this.userService.saveRecipe(user.id, recipeId);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async unsaveRecipe(
    @CurrentUser() user: client.User,
    @Args('recipeId') recipeId: string,
  ) {
    await this.userService.unsaveRecipe(user.id, recipeId);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [String])
  async mySavedRecipeIds(@CurrentUser() user: client.User) {
    return this.userService.getSavedRecipeIds(user.id);
  }
}