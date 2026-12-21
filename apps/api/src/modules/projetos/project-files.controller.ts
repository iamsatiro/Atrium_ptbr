import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import type { FileCategory } from "@atrium/database";
import { MAX_FILE_SIZE_BYTES } from "@atrium/shared";
import type { Response } from "express";
import {
  AuthGuard,
  contentDisposition,
  CurrentOrg,
  TempFileInterceptor,
} from "../../core";
import type { FullOrganization } from "../../core";
import {
  SendFilesForSignatureDto,
  UpdateFileValidationDto,
  UploadProjectFileDto,
} from "./dto/project-file.dto";
import { ProjectFilesService } from "./project-files.service";

@Controller("projetos/:projectId/files")
@UseGuards(AuthGuard)
export class ProjectFilesController {
  constructor(private files: ProjectFilesService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Query("categoria") categoria?: FileCategory,
  ): Promise<unknown> {
    return this.files.findAll(org.id, projectId, categoria);
  }

  @Post()
  @UseInterceptors(TempFileInterceptor("file", MAX_FILE_SIZE_BYTES))
  upload(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadProjectFileDto,
  ): Promise<unknown> {
    return this.files.upload(org.id, projectId, file, dto);
  }

  @Get(":fileId/download")
  async download(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
    @Res() res: Response,
  ) {
    const { body, nomeOriginal } = await this.files.download(
      org.id,
      projectId,
      fileId,
    );
    res.setHeader("Content-Disposition", contentDisposition(nomeOriginal, "attachment"));
    res.setHeader("Content-Type", "application/octet-stream");
    body.pipe(res);
  }

  @Get(":fileId/preview")
  async preview(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
    @Res() res: Response,
  ) {
    const { body, nomeOriginal } = await this.files.preview(
      org.id,
      projectId,
      fileId,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", contentDisposition(nomeOriginal, "inline"));
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    body.pipe(res);
  }

  @Post("send-for-signature")
  sendForSignature(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Body() dto: SendFilesForSignatureDto,
  ): Promise<unknown> {
    return this.files.sendPendingSignatureEmail(org.id, projectId, dto);
  }

  @Post(":fileId/revalidate")
  revalidate(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
  ): Promise<unknown> {
    return this.files.revalidate(org.id, projectId, fileId);
  }

  @Patch(":fileId")
  updateValidation(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
    @Body() dto: UpdateFileValidationDto,
  ): Promise<unknown> {
    return this.files.updateValidation(org.id, projectId, fileId, dto);
  }

  @Delete(":fileId")
  remove(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
  ) {
    return this.files.remove(org.id, projectId, fileId);
  }
}
