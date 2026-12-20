import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { STORAGE_PROVIDER } from "./storage.interface";
import { LocalStorage } from "./local.storage";
import { S3Storage } from "./s3.storage";

@Global()
@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>("STORAGE_PROVIDER", "local").toLowerCase();
        if (provider === "s3") {
          return new S3Storage(config);
        }
        return new LocalStorage(config);
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
