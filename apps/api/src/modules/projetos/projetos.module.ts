import { Module } from "@nestjs/common";
import { ChecklistsController } from "./checklists.controller";
import { ChecklistsService } from "./checklists.service";
import { ProjectFilesController } from "./project-files.controller";
import { ProjectFilesService } from "./project-files.service";
import { ProjectsController } from "./projects.controller";
import { ProjectsService } from "./projects.service";
import { SignatureValidatorService } from "./signature/signature-validator.service";

@Module({
  controllers: [
    ProjectsController,
    ChecklistsController,
    ProjectFilesController,
  ],
  providers: [
    ProjectsService,
    ChecklistsService,
    ProjectFilesService,
    SignatureValidatorService,
  ],
  exports: [
    ProjectsService,
    ChecklistsService,
    ProjectFilesService,
    SignatureValidatorService,
  ],
})
export class ProjetosModule {}
