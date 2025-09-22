import {
  ValidationPipe,
  VersioningType,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PrismaService } from './utils/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // Config service (if used via @nestjs/config)
  const configService = app.get(ConfigService);
  const prismaService = app.get(PrismaService);

  // Graceful shutdown
  await prismaService.enableShutdownHooks(app);

  // Global pipes for DTO validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Security headers
  app.use(helmet());

  // API versioning (useful if you later add REST endpoints alongside GraphQL)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: VERSION_NEUTRAL,
  });

  app.enableCors({
    origin: configService.get('*'),
    credentials: true,
  });

  const port = process.env.PORT ?? 3050;
  await app.listen(port);

  console.log(
    `CookBook Connect running on http://localhost:${port}/graphql`,
  );
}
bootstrap();
