// import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
// import { AuthService } from './auth.service';
// import { Auth } from './entities/auth.entity';
// import { CreateAuthInput } from './dto/create-auth.input';
// import { UpdateAuthInput } from './dto/update-auth.input';

// @Resolver(() => Auth)
// export class AuthResolver {
//   constructor(private readonly authService: AuthService) {}

//   @Mutation(() => Auth)
//   createAuth(@Args('createAuthInput') createAuthInput: CreateAuthInput) {
//     return this.authService.create(createAuthInput);
//   }

//   @Query(() => [Auth], { name: 'auth' })
//   findAll() {
//     return this.authService.findAll();
//   }

//   @Query(() => Auth, { name: 'auth' })
//   findOne(@Args('id', { type: () => Int }) id: number) {
//     return this.authService.findOne(id);
//   }

//   @Mutation(() => Auth)
//   updateAuth(@Args('updateAuthInput') updateAuthInput: UpdateAuthInput) {
//     return this.authService.update(updateAuthInput.id, updateAuthInput);
//   }

//   @Mutation(() => Auth)
//   removeAuth(@Args('id', { type: () => Int }) id: number) {
//     return this.authService.remove(id);
//   }
// }


import { Resolver, Mutation, Args } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import { LoginInput } from './dto/login.input';
import { PrismaService } from 'src/utils/prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';
import User from '@prisma/client';

@Resolver()
export class AuthResolver {
  constructor(
    private authService: AuthService,
    private prisma: PrismaService,
  ) {}

  @Mutation(() => User)
  async register(
    @Args('username') username: string,
    @Args('email') email: string,
    @Args('password') password: string,
  ) {
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new BadRequestException('Email already registered');
    const user = await this.authService.register(username, email, password);
    // Remove password before returning
    // (we map to the User GraphQL type which excludes password)
    return user;
  }

  @Mutation(() => String)
  async login(@Args('input') input: LoginInput) {
    const user = await this.authService.validateUser(
      input.email,
      input.password,
    );
    if (!user) throw new BadRequestException('Invalid credentials');
    const result = await this.authService.login(user);
    return result.accessToken;
  }
}
