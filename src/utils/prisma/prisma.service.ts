import {
  Injectable,
  OnModuleInit,
  INestApplication,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // Optional helper to close when app stops
  async enableShutdownHooks(app: INestApplication) {
    // Prisma 5+ with the library engine no longer supports $on('beforeExit').
    // Register Node process listeners instead so the Nest app and Prisma client
    // can shut down gracefully.
    const shutdown = async () => {
      try {
        await app.close();
      } catch (e) {
        // ignore
      }
      try {
        await this.$disconnect();
      } catch (e) {
        // ignore
      }
    };

    // beforeExit: invoked when Node's event loop is empty
    process.once('beforeExit', shutdown);

    // SIGINT (Ctrl+C)
    process.once('SIGINT', async () => {
      await shutdown();
      // Ensure process exits after graceful shutdown
      process.exit(0);
    });

    // SIGTERM (docker, systemd)
    process.once('SIGTERM', async () => {
      await shutdown();
      process.exit(0);
    });
  }
}
