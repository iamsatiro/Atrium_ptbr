import { Module } from "@nestjs/common";
import { ClientsController } from "./clients.controller";
import { ClientsService } from "./clients.service";
import { CrmNextController } from "./crm-next.controller";
import { CrmNextService } from "./crm-next.service";

@Module({
  controllers: [ClientsController, CrmNextController],
  providers: [ClientsService, CrmNextService],
  exports: [ClientsService, CrmNextService],
})
export class CrmModule {}
