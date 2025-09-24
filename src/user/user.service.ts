// src/user/user.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/utils/prisma/prisma.service';
import { UpdateProfileInput } from '../user/dto/update-user.input';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const data: any = {};

    if (typeof input.username !== 'undefined' && input.username !== null) {
      data.username = input.username;
    }
    if (typeof input.bio !== 'undefined' && input.bio !== null) {
      data.bio = input.bio;
    }
    if (typeof input.avatarUrl !== 'undefined' && input.avatarUrl !== null) {
      data.avatarUrl = input.avatarUrl;
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
    });
  }

  async followUser(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new ConflictException('You cannot follow yourself');
    }

    const existingFollow = await this.prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });

    if (existingFollow) {
      throw new ConflictException('Already following this user');
    }

    return this.prisma.follow.create({
      data: {
        followerId,
        followingId,
      },
    });
  }

  async unfollowUser(followerId: string, followingId: string) {
    return this.prisma.follow.delete({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });
  }

  async getFollowers(userId: string) {
    const follows = await this.prisma.follow.findMany({
      where: { followingId: userId },
      include: { follower: true },
    });
    return follows.map(follow => follow.follower);
  }

  async getFollowing(userId: string) {
    const follows = await this.prisma.follow.findMany({
      where: { followerId: userId },
      include: { following: true },
    });
    return follows.map(follow => follow.following);
  }

  async saveRecipe(userId: string, recipeId: string) {
    // Check if recipe exists
    const recipe = await this.prisma.recipe.findUnique({
      where: { id: recipeId },
    });
    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    // Check if already saved
    const existingFavorite = await this.prisma.favorite.findUnique({
      where: {
        userId_recipeId: {
          userId,
          recipeId,
        },
      },
    });

    if (existingFavorite) {
      throw new ConflictException('Recipe already saved');
    }

    return this.prisma.favorite.create({
      data: {
        userId,
        recipeId,
      },
    });
  }

  async unsaveRecipe(userId: string, recipeId: string) {
    return this.prisma.favorite.delete({
      where: {
        userId_recipeId: {
          userId,
          recipeId,
        },
      },
    });
  }

  async getSavedRecipes(userId: string) {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      include: { recipe: true },
    });
    return favorites.map(fav => fav.recipe);
  }

  async getSavedRecipeIds(userId: string): Promise<string[]> {
    const favorites = await this.prisma.favorite.findMany({
      where: { userId },
      select: { recipeId: true },
    });
    return favorites.map(fav => fav.recipeId);
  }
}