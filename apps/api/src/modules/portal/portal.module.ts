import { Module } from "@nestjs/common";
import { ProjetosModule } from "../projetos";
import { PortalAccessController } from "./portal-access.controller";
import { PortalAccessService } from "./portal-access.service";
import { PortalController } from "./portal.controller";
import { PortalAuthGuard } from "./portal.guard";
import { PortalService } from "./portal.service";

@Module({
  imports: [ProjetosModule],
  controllers: [PortalController, PortalAccessController],
  providers: [PortalService, PortalAccessService, PortalAuthGuard],
  exports: [PortalService, PortalAccessService],
})
export class PortalModule {}
