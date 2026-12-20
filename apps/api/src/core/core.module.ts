import { Module } from "@nestjs/common";
import { AuthModule } from "./auth/auth.module";
import { HealthController } from "./health.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { StorageModule } from "./storage/storage.module";

@Module({
  imports: [PrismaModule, StorageModule, AuthModule],
  controllers: [HealthController],
  exports: [PrismaModule, StorageModule, AuthModule],
})
export class CoreModule {}
