import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from 'src/utils/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { JwtPayload, LoginResponse } from 'src/utils/types/interfaces';
import { User } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<User, 'password'>> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: _, ...result } = user;
    return result;
  }

  // async login(user: Omit<User, 'password'>): Promise<LoginResponse> {
  //   const payload = { sub: user.id, email: user.email };
  //   return {
  //     accessToken: this.jwtService.sign(payload),
  //     user,
  //   };
  // }

  async login(user: Omit<User, 'password'>): Promise<LoginResponse> {
  const payload = { 
    sub: user.id, 
    email: user.email,
    username: user.username  // Add this line if you need username in your JWT
  };
  return {
    accessToken: this.jwtService.sign(payload),
    user,  // This is the full user object (without password) that will be returned immediately
  };
}

  async register(
    username: string,
    email: string,
    password: string,
  ): Promise<Omit<User, 'password'>> {
    // Check if user exists
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      throw new ConflictException(
        'User with this email or username already exists',
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
      },
    });

    const { password: _, ...result } = user;
    return result;
  }
}
