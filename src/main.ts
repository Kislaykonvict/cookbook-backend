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
// import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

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

  // Security headers - temporarily disabled for debugging
  // app.use(helmet());

  // API versioning (useful if you later add REST endpoints alongside GraphQL)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: VERSION_NEUTRAL,
  });

  // Enable CORS for development
  app.enableCors({
    origin: true, // Allow all origins
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Accept, Authorization',
  });

  // const config = new DocumentBuilder()
  //   .setTitle('Cookbook API')
  //   .setDescription('The Cookbook API description')
  //   .setVersion('1.0')
  //   .addBearerAuth()
  //   .build();

  // const document = SwaggerModule.createDocument(app, config);
  // SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? 3050;
  
  // Add debug logs
  console.log('Starting NestJS application...');
  console.log('Environment:', process.env.NODE_ENV || 'development');
  
  try {
    await app.listen(port);
    console.log(`\n Server is running on: http://localhost:${port}`);
    console.log(` GraphQL Playground: http://localhost:${port}/graphql`);
    
    // Log basic server info
    console.log('\nServer is ready to accept connections');
    
    // Simple route logging (removed the problematic router access)
    console.log('\nAvailable endpoints:');
    console.log('GET    /graphql - GraphQL Playground');
    console.log('POST   /graphql - GraphQL Endpoint');
    
    // If you need to debug routes, you can use this alternative approach:
    // const server = app.getHttpServer();
    // const router = server._events.request._router;
    // if (router && router.stack) {
    //   console.log('\nRegistered routes:');
    //   router.stack.forEach((layer: any) => {
    //     if (layer.route) {
    //       const methods = layer.route.methods || {};
    //       const method = Object.keys(methods)[0]?.toUpperCase() || 'GET';
    //       console.log(`${method.padEnd(6)} ${layer.route.path}`);
    //     }
    //   });
    // }
  } catch (error) {
    console.error('\n Failed to start server:', error);
    process.exit(1);
  }
  // console.log(
  //   `Swagger documentation is available at: ${await app.getUrl()}/api`,
  // );
}
bootstrap();
