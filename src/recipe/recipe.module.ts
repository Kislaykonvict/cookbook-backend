import { Module } from '@nestjs/common';
import { RecipeService } from './recipe.service';
import { RecipeResolver } from './recipe.resolver';
import { PrismaService } from 'src/utils/prisma/prisma.service';

@Module({
  providers: [RecipeResolver, RecipeService, PrismaService],
  exports: [RecipeService]
})
export class RecipeModule {}
