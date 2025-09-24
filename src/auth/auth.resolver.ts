// src/auth/auth.resolver.ts
import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import {
  LoginResponse,
  RegisterResponse,
  LoginInput,
  RegisterInput,
} from './dto/auth.dto';
import { JwtAuthGuard } from '../utils/jwt/jwt-auth.guard';
import { CurrentUser } from '../utils/jwt/current-user.decorator';
import * as client from '@prisma/client';
import { AuthUser } from './dto/auth.dto';
import {
  UseGuards,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('Authentication')
@Resolver(() => AuthUser)
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({ summary: 'Register a new user' })
  @Mutation(() => RegisterResponse)
  async register(
    @Args('input') input: RegisterInput,
  ): Promise<RegisterResponse> {
    try {
      return await this.authService.register(
        input.username,
        input.email,
        input.password,
      );
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @ApiOperation({ summary: 'Login user' })
  @Mutation(() => LoginResponse)
  async login(@Args('input') input: LoginInput): Promise<LoginResponse> {
    try {
      const user = await this.authService.validateUser(
        input.email,
        input.password,
      );
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }
      return this.authService.login(user);
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }

  @ApiOperation({ summary: 'Get current user profile' })
  @ApiBearerAuth()
  @Query(() => AuthUser)
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: client.User): Promise<AuthUser> {
    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }
    return user;
  }
}
