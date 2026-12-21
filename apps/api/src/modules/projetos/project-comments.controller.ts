import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard, CurrentMember, CurrentOrg, CurrentUser } from "../../core";
import type { FullOrganization, OrgMember } from "../../core";
import {
  CreateProjectCommentDto,
  UpdateProjectCommentDto,
} from "./dto/project-comment.dto";
import { ProjectCommentsService } from "./project-comments.service";

@Controller("projetos/:projectId/comments")
@UseGuards(AuthGuard)
export class ProjectCommentsController {
  constructor(private comments: ProjectCommentsService) {}

  @Get()
  findAll(
    @CurrentOrg() org: FullOrganization,
    @Param("projectId") projectId: string,
  ): Promise<unknown> {
    return this.comments.findAll(org.id, projectId);
  }

  @Post()
  create(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Param("projectId") projectId: string,
    @Body() dto: CreateProjectCommentDto,
  ): Promise<unknown> {
    return this.comments.create(org.id, projectId, user.id, dto);
  }

  @Patch(":commentId")
  update(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @Param("projectId") projectId: string,
    @Param("commentId") commentId: string,
    @Body() dto: UpdateProjectCommentDto,
  ): Promise<unknown> {
    return this.comments.update(org.id, projectId, commentId, user.id, dto);
  }

  @Delete(":commentId")
  remove(
    @CurrentOrg() org: FullOrganization,
    @CurrentUser() user: { id: string },
    @CurrentMember() member: OrgMember,
    @Param("projectId") projectId: string,
    @Param("commentId") commentId: string,
  ): Promise<unknown> {
    return this.comments.remove(
      org.id,
      projectId,
      commentId,
      user.id,
      member.role,
    );
  }
}
