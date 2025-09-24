// src/recipe/recipe.service.ts
import { 
  Injectable, 
  NotFoundException, 
  ForbiddenException,
  BadRequestException
} from '@nestjs/common';
import { PrismaService } from 'src/utils/prisma/prisma.service';
import { 
  CreateRecipeInput, 
  UpdateRecipeInput, 
  RateRecipeInput,
  CommentInput,
  UpdateCommentInput,
  RecipeFilterInput,
  PaginationInput
} from './dto/recipe.input';

import { Prisma, Unit } from '@prisma/client';

@Injectable()
export class RecipeService {
  constructor(private prisma: PrismaService) {}

  // Recipe CRUD
  async create(userId: string, createRecipeDto: CreateRecipeInput) {
    const { ingredients, instructions, tagNames, ...recipeData } = createRecipeDto;
    
    // Generate a slug from the title
    const slug = recipeData.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')  // Remove special chars
      .replace(/\s+/g, '-')      // Replace spaces with -
      .replace(/-+/g, '-')       // Replace multiple - with single -
      .trim();

    return this.prisma.recipe.create({
      data: {
        ...recipeData,
        slug,
        author: {
          connect: { id: userId }
        },
        ingredients: {
          create: ingredients.map(ing => ({
            quantity: ing.quantity,
            unit: ing.unit as Unit,
            note: ing.note,
            ingredient: {
              connectOrCreate: {
                where: { name: ing.name },
                create: { 
                  name: ing.name,
                  normalizedName: ing.name.toLowerCase()
                }
              }
            }
          }))
        },
        instructions: {
          create: instructions.map((inst, index) => ({
            stepNumber: index + 1,
            content: inst.description,
          }))
        },
        ...(tagNames && tagNames.length > 0 && {
          tags: {
            create: tagNames.map(tagName => ({
              tag: {
                connectOrCreate: {
                  where: { name: tagName },
                  create: { name: tagName }
                }
              }
            }))
          }
        })
      },
      include: this.includeRecipeRelations()
    });
  }

  async findOne(id: string, userId?: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      include: this.includeRecipeRelations()
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    if (!recipe.isPublic && recipe.authorId !== userId) {
      throw new ForbiddenException('You do not have permission to view this recipe');
    }

    return this.formatRecipeResponse(recipe);
  }

  async findAll(
    filter: RecipeFilterInput = {}, 
    pagination: PaginationInput = { page: 1, pageSize: 10 },
    userId?: string
  ) {
    const where: Prisma.RecipeWhereInput = {};

    if (filter.search) {
      where.OR = [
        { title: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } }
      ];
    }

    if (filter.ingredientIds?.length) {
      where.ingredients = {
        some: {
          ingredientId: { in: filter.ingredientIds }
        }
      };
    }

    if (filter.tagIds?.length) {
      where.tags = {
        some: {
          id: { in: filter.tagIds }
        }
      };
    }

    if (filter.authorId) {
      where.authorId = filter.authorId;
    }

    if (filter.minRating) {
      where.ratings = {
        some: {
          score: { gte: filter.minRating }  // Changed from value to score
        }
      };
    }

    if (filter.isPublic !== undefined) {
      where.isPublic = filter.isPublic;
    } else if (!userId) {
      where.isPublic = true;
    } else if (userId) {
      // Show user's private recipes and all public ones
      where.OR = [
        { isPublic: true },
        { authorId: userId }
      ];
    }

    const orderBy: Prisma.RecipeOrderByWithRelationInput = {};
    if (filter.orderBy) {
      orderBy[filter.orderBy] = filter.orderDirection || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [total, items] = await Promise.all([
      this.prisma.recipe.count({ where }),
      this.prisma.recipe.findMany({
        where,
        include: this.includeRecipeRelations(),
        orderBy,
        skip: (pagination.page - 1) * pagination.pageSize,
        take: pagination.pageSize,
      })
    ]);

    return {
      items: items.map(recipe => this.formatRecipeResponse(recipe)),
      total,
      page: pagination.page,
      pageSize: pagination.pageSize
    };
  }

  async update(userId: string, updateRecipeDto: UpdateRecipeInput) {
    const { id, ingredients, instructions, tagNames, ...updateData } = updateRecipeDto;
    
    // Verify recipe exists and user has permission
    const recipe = await this.prisma.recipe.findUnique({
      where: { id }
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    if (recipe.authorId !== userId) {
      throw new ForbiddenException('You can only update your own recipes');
    }

    return this.prisma.recipe.update({
      where: { id },
      data: {
        ...updateData,
        ...(ingredients && {
          ingredients: {
            deleteMany: {},
            create: ingredients.map(ing => ({
              quantity: ing.quantity,
              unit: ing.unit as Unit,
              note: ing.note,
              ingredient: {
                connectOrCreate: {
                  where: { name: ing.name },
                  create: { 
                    name: ing.name,
                    normalizedName: ing.name.toLowerCase()
                  }
                }
              }
            }))
          }
        }),
        ...(instructions && {
          instructions: {
            deleteMany: {},
            create: instructions.map((inst, index) => ({
              stepNumber: index + 1,
              content: inst.description,
            }))
          }
        }),
        ...(tagNames && {
          tags: {
            deleteMany: {},
            create: tagNames.map(tagName => ({
              tag: {
                connectOrCreate: {
                  where: { name: tagName },
                  create: { name: tagName }
                }
              }
            }))
          }
        })
      },
      include: this.includeRecipeRelations()
    });
  }

  async remove(userId: string, id: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id }
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    if (recipe.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own recipes');
    }

    return this.prisma.recipe.delete({
      where: { id }
    });
  }

  // Rating methods
  async rateRecipe(userId: string, { recipeId, score, review }: { recipeId: string, score: number, review?: string }) {
  // Validate the score
  if (score < 1 || score > 5) {
    throw new BadRequestException('Rating score must be between 1 and 5');
  }

  // Check if recipe exists
  const recipe = await this.prisma.recipe.findUnique({
    where: { id: recipeId }
  });

  if (!recipe) {
    throw new NotFoundException('Recipe not found');
  }

  // Check if user is trying to rate their own recipe
  if (recipe.authorId === userId) {
    throw new ForbiddenException('You cannot rate your own recipe');
  }

  // Check if recipe is private and user is not the author
  if (!recipe.isPublic && recipe.authorId !== userId) {
    throw new ForbiddenException('You cannot rate a private recipe');
  }

  // Upsert the rating
  return this.prisma.rating.upsert({
    where: {
      userId_recipeId: {
        userId,
        recipeId
      }
    },
    update: { 
      score,
      review,
    },
    create: {
      score,
      review,
      user: { connect: { id: userId } },
      recipe: { connect: { id: recipeId } }
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          avatarUrl: true
        }
      }
    }
  });
}

  async getUserRating(userId: string, recipeId: string) {
    return this.prisma.rating.findUnique({
      where: {
        userId_recipeId: {
          userId,
          recipeId
        }
      }
    });
  }

  // Comment methods
  async addComment(userId: string, { recipeId, content }: CommentInput) {
    // Check if recipe exists and is public or belongs to user
    const recipe = await this.prisma.recipe.findUnique({
      where: { id: recipeId }
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    if (!recipe.isPublic && recipe.authorId !== userId) {
      throw new ForbiddenException('You cannot comment on private recipes');
    }

    return this.prisma.comment.create({
      data: {
        content,
        user: { connect: { id: userId } },
        recipe: { connect: { id: recipeId } }
      }
    });
  }

  async updateComment(userId: string, { id, content }: UpdateCommentInput) {
    const comment = await this.prisma.comment.findUnique({
      where: { id }
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only update your own comments');
    }

    return this.prisma.comment.update({
      where: { id },
      data: { content }
    });
  }

  async removeComment(userId: string, id: string) {
    const comment = await this.prisma.comment.findUnique({
      where: { id }
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Allow recipe author or comment author to delete
    if (comment.userId !== userId) {
      const recipe = await this.prisma.recipe.findUnique({
        where: { id: comment.recipeId }
      });
      
      // Add null check for recipe
      if (!recipe) {
        throw new NotFoundException('Recipe not found');
      }
      
      if (recipe.authorId !== userId) {
        throw new ForbiddenException('You can only delete your own comments');
      }
    }

    return this.prisma.comment.delete({
      where: { id }
    });
  }

  async getRecipeComments(recipeId: string) {
    return this.prisma.comment.findMany({
      where: { recipeId },
      include: {
        user: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  // Complex queries
  async getPopularRecipes(limit: number = 10) {
    return this.prisma.recipe.findMany({
      where: { isPublic: true },
      include: {
        ratings: true,
        favorites: true,
        author: true
      },
      orderBy: {
        ratings: {
          _count: 'desc'
        }
      },
      take: limit
    }).then(recipes => 
      recipes.map(recipe => this.formatRecipeResponse(recipe))
    );
  }

  async searchRecipesByIngredients(ingredientNames: string[], limit: number = 10) {
    return this.prisma.recipe.findMany({
      where: {
        isPublic: true,
        ingredients: {
          some: {
            ingredient: {
              name: { in: ingredientNames }
            }
          }
        }
      },
      include: this.includeRecipeRelations(),
      take: limit
    }).then(recipes => 
      recipes.map(recipe => this.formatRecipeResponse(recipe))
    );
  }

  async getUserFeed(userId: string, limit: number = 10) {
    // Get users that the current user is following
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true }
    });

    const followingIds = following.map(f => f.followingId);

    return this.prisma.recipe.findMany({
      where: {
        authorId: { in: followingIds },
        isPublic: true
      },
      include: this.includeRecipeRelations(),
      orderBy: { createdAt: 'desc' },
      take: limit
    }).then(recipes => 
      recipes.map(recipe => this.formatRecipeResponse(recipe))
    );
  }

  async getRecommendedRecipes(userId: string, limit = 10) {
    // Get user's rated recipes
    const userRatings = await this.prisma.rating.findMany({
      where: { userId },
      select: { recipeId: true }
    });

    if (userRatings.length === 0) {
      // If user hasn't rated any recipes, return popular recipes
      return this.prisma.recipe.findMany({
        where: { isPublic: true },
        include: this.includeRecipeRelations(),
        orderBy: {
          ratings: {
            _count: 'desc'
          }
        },
        take: limit
      });
    }

    // Get high-rated recipes by this user
    const highRatedRecipes = await this.prisma.rating.groupBy({
      by: ['recipeId'],
      where: {
        userId,
        score: { gte: 4 }  // Changed from value to score
      },
      having: {
        score: {
          _avg: { gte: 4 }
        }
      }
    });

    const highRatedRecipeIds = highRatedRecipes.map(r => r.recipeId);

    // Get tags from user's high-rated recipes
    const favoriteTags = await this.prisma.recipeTag.findMany({
      where: {
        recipe: {  // Changed from recipes to recipe
          id: { in: highRatedRecipeIds }
        }
      },
      select: { tag: true }  // Changed to select the tag relation
    });

    // Find recipes with similar tags that user hasn't rated
    return this.prisma.recipe.findMany({
      where: {
        isPublic: true,
        id: { notIn: userRatings.map(r => r.recipeId) },
        tags: {
          some: {
            tag: {
              id: { in: favoriteTags.map(t => t.tag.id) }
            }
          }
        }
      },
      include: this.includeRecipeRelations(),
      orderBy: [{
        ratings: {
          _count: 'desc'
        }
      }],
      take: limit
    });
  }

  async getRecipeRatings(recipeId: string) {
    return this.prisma.rating.findMany({
      where: { recipeId },
      select: { 
        score: true,  // Changed from 'value' to 'score' to match your schema
        userId: true,
        review: true,
        createdAt: true
      }
    });
  }

  // Helper methods
  private includeRecipeRelations() {
    return {
      ingredients: {
        include: { 
          ingredient: true 
        }
      },
      instructions: {
        orderBy: {
          stepNumber: 'asc'
        }
      },
      author: {
        select: {
          id: true,
          username: true,
          avatarUrl: true
        }
      },
      ratings: true,
      comments: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatarUrl: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      tags: {
        include: {
          tag: true
        }
      },
      favorites: true,
      images: {  // Only one images property should exist
        orderBy: {
          order: 'asc' as const
        }
      }
    } as const;  // Add 'as const' for better type inference
  }
  async getFavoriteCount(recipeId: string): Promise<number> {
    return this.prisma.favorite.count({
      where: { recipeId }
    });
  }

  private formatRecipeResponse(recipe: any) {
    const { ratings, favorites, ...rest } = recipe;
    
    // Calculate average rating
    const averageRating = ratings?.length > 0
      ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length  // Changed from r.value to r.score
      : null;

    return {
      ...rest,
      averageRating,
      ratingCount: ratings?.length || 0,
      favoriteCount: favorites?.length || 0,
      ingredients: recipe.ingredients?.map(ri => ({
        id: ri.id,
        name: ri.ingredient.name,
        quantity: ri.quantity,
        unit: ri.unit,
        note: ri.note
      })) || [],
      instructions: recipe.instructions?.map((inst: any) => ({
        id: inst.id,
        step: inst.stepNumber,  // Changed from step to stepNumber
        content: inst.content,  // Changed from description to content
        imageUrl: inst.imageUrl
      })) || [],
      // Add other relations as needed
    };
  }

  /**
   * Get all images for a recipe in the correct order
   */
  async getRecipeImages(recipeId: string) {
    return this.prisma.recipeImage.findMany({
      where: { recipeId },
      orderBy: { order: 'asc' }
    });
  }

  /**
   * Private method to get recipe details with all relations
   */
  private async getRecipeWithDetails(id: string, userId?: string) {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      include: this.includeRecipeRelations()
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    if (!recipe.isPublic && recipe.authorId !== userId) {
      throw new ForbiddenException('You do not have permission to view this recipe');
    }

    return this.formatRecipeResponse(recipe);
  }
}