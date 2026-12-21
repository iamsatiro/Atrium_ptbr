import { Module } from "@nestjs/common";
import { ChecklistsController } from "./checklists.controller";
import { ChecklistsService } from "./checklists.service";
import { ProjectCommentsController } from "./project-comments.controller";
import { ProjectCommentsService } from "./project-comments.service";
import { ProjectContractBillingController } from "./project-contract-billing.controller";
import { ProjectContractBillingService } from "./project-contract-billing.service";
import { ProjectFilesController } from "./project-files.controller";
import { ProjectFilesService } from "./project-files.service";
import { ProjectRequiredDocsController } from "./project-required-docs.controller";
import { ProjectsController } from "./projects.controller";
import { ProjectsService } from "./projects.service";
import { SignatureValidatorService } from "./signature/signature-validator.service";

@Module({
  controllers: [
    ProjectsController,
    ChecklistsController,
    ProjectFilesController,
    ProjectCommentsController,
    ProjectRequiredDocsController,
    ProjectContractBillingController,
  ],
  providers: [
    ProjectsService,
    ChecklistsService,
    ProjectFilesService,
    ProjectCommentsService,
    ProjectContractBillingService,
    SignatureValidatorService,
  ],
  exports: [
    ProjectsService,
    ChecklistsService,
    ProjectFilesService,
    ProjectCommentsService,
    ProjectContractBillingService,
    SignatureValidatorService,
  ],
})
export class ProjetosModule {}
