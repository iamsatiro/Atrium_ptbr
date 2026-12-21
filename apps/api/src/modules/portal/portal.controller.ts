import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { MAX_FILE_SIZE_BYTES } from "@atrium/shared";
import type { Request, Response } from "express";
import {
  contentDisposition,
  Public,
  secureCookies,
  TempFileInterceptor,
} from "../../core";
import { ProjectContractBillingService } from "../projetos/project-contract-billing.service";
import {
  PortalUploadFileDto,
  RequestMagicLinkDto,
  VerifyMagicLinkDto,
} from "./dto/portal.dto";
import {
  PORTAL_SESSION_COOKIE,
  PortalAuthGuard,
  type PortalSessionContext,
} from "./portal.guard";
import { PortalService } from "./portal.service";

type PortalRequest = Request & { portalSession: PortalSessionContext };

@Controller("portal")
export class PortalController {
  constructor(
    private portal: PortalService,
    private contractBilling: ProjectContractBillingService,
  ) {}

  @Public()
  @Post("auth/verify")
  async verify(
    @Body() dto: VerifyMagicLinkDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.portal.verifyMagicLink(
      dto.token,
      req.ip,
      req.headers["user-agent"],
    );

    res.cookie(PORTAL_SESSION_COOKIE, result.rawSessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookies(),
      path: "/",
      maxAge: 30 * 86_400_000,
    });

    return {
      authenticated: true,
      projectId: result.projectId,
      user: result.user,
      client: result.client,
      organization: result.organization,
    };
  }

  @Public()
  @Post("auth/request-link")
  requestLink(@Body() dto: RequestMagicLinkDto): Promise<unknown> {
    return this.portal.requestNewMagicLink(dto.email);
  }

  @UseGuards(PortalAuthGuard)
  @Post("auth/logout")
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const raw = req.cookies?.[PORTAL_SESSION_COOKIE];
    await this.portal.logout(raw);
    res.clearCookie(PORTAL_SESSION_COOKIE, { path: "/" });
    return { ok: true };
  }

  @UseGuards(PortalAuthGuard)
  @Get("me")
  me(@Req() req: PortalRequest) {
    return req.portalSession;
  }

  @UseGuards(PortalAuthGuard)
  @Get("projects")
  listProjects(@Req() req: PortalRequest): Promise<unknown> {
    return this.portal.listClientProjects(
      req.portalSession.organizationId,
      req.portalSession.userId,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Get("projects/:projectId")
  getProject(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    return this.portal.getClientProject(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Post("projects/:projectId/files")
  @UseInterceptors(TempFileInterceptor("file", MAX_FILE_SIZE_BYTES))
  uploadFile(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: PortalUploadFileDto,
  ): Promise<unknown> {
    return this.portal.uploadClientFile(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
      file,
      dto,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Post("projects/:projectId/files/:fileId/replace")
  @UseInterceptors(TempFileInterceptor("file", MAX_FILE_SIZE_BYTES))
  replaceFile(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<unknown> {
    return this.portal.replaceClientFile(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
      fileId,
      file,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Delete("projects/:projectId/files/:fileId")
  deleteFile(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
  ): Promise<unknown> {
    return this.portal.deleteClientFile(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
      fileId,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Get("projects/:projectId/files/:fileId/download")
  async downloadFile(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
    @Param("fileId") fileId: string,
    @Res() res: Response,
  ) {
    const { body, nomeOriginal } = await this.portal.downloadClientFile(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
      fileId,
    );
    res.setHeader("Content-Disposition", contentDisposition(nomeOriginal, "attachment"));
    res.setHeader("Content-Type", "application/octet-stream");
    body.pipe(res);
  }

  @UseGuards(PortalAuthGuard)
  @Get("projects/:projectId/contract-billing")
  async getContractBilling(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    await this.portal.assertClientOwnsProjectForBilling(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
    );
    return this.contractBilling.getForProject(
      req.portalSession.organizationId,
      projectId,
    );
  }

  @UseGuards(PortalAuthGuard)
  @Get("projects/:projectId/contract-billing/contract-pdf")
  async downloadContractPdf(
    @Req() req: PortalRequest,
    @Param("projectId") projectId: string,
    @Res() res: Response,
  ) {
    await this.portal.assertClientOwnsProjectForBilling(
      req.portalSession.organizationId,
      req.portalSession.userId,
      projectId,
    );
    const { body, fileName } = await this.contractBilling.downloadContractPdf(
      req.portalSession.organizationId,
      projectId,
    );
    res.setHeader("Content-Disposition", contentDisposition(fileName, "attachment"));
    res.setHeader("Content-Type", "application/pdf");
    body.pipe(res);
  }
}
