"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MessageSquare, Pencil, Send, Trash2 } from "lucide-react";
import { EmptyState, initials, useConfirm, useSession, useToast } from "@/core";
import {
  createProjectComment,
  deleteProjectComment,
  listProjectComments,
  listProjectTeamMembers,
  updateProjectComment,
} from "../api";
import type { ProjectComment, ProjectTeamMember } from "../types";

export function ProjectCommentsTab({ projectId }: { projectId: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const session = useSession();

  const [comments, setComments] = useState<ProjectComment[]>([]);
  const [members, setMembers] = useState<ProjectTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [mentionedIds, setMentionedIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cmtList, memberList] = await Promise.all([
        listProjectComments(projectId),
        listProjectTeamMembers(),
      ]);
      setComments(cmtList);
      setMembers(memberList);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar comentários");
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return members.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
  }, [members, mentionQuery]);

  const handleTextChange = (value: string) => {
    setContent(value);
    const match = value.match(/(?:^|\s)@([^\s@]*)$/);
    setMentionQuery(match ? match[1] : null);
  };

  const insertMention = (member: ProjectTeamMember) => {
    const next = content.replace(/(^|\s)@([^\s@]*)$/, `$1@${member.name} `);
    setContent(next);
    setMentionedIds((prev) => (prev.includes(member.id) ? prev : [...prev, member.id]));
    setMentionQuery(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSubmitting(true);
    try {
      const created = await createProjectComment(projectId, {
        content: content.trim(),
        mentionedUserIds: mentionedIds,
      });
      setComments((prev) => [...prev, created]);
      setContent("");
      setMentionedIds([]);
      setMentionQuery(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar comentário");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (commentId: string) => {
    if (!editingContent.trim()) return;
    try {
      const updated = await updateProjectComment(projectId, commentId, {
        content: editingContent.trim(),
      });
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
      setEditingId(null);
      setEditingContent("");
      toast.success("Comentário atualizado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar comentário");
    }
  };

  const handleDelete = async (comment: ProjectComment) => {
    const ok = await confirm({
      title: "Excluir comentário",
      message: "Tem certeza que deseja excluir este comentário interno?",
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;
    try {
      await deleteProjectComment(projectId, comment.id);
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      toast.success("Comentário excluído.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir comentário");
    }
  };

  const currentUserId = session.userId;
  const currentRole = session.role;
  const isAdminOrOwner = currentRole === "owner" || currentRole === "admin";

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="border border-[var(--border)] rounded-xl p-4 space-y-3 bg-[var(--muted)]/20 relative"
      >
        <label htmlFor="project-comment-input" className="text-xs font-semibold block">
          Novo Comentário Interno (use @ para mencionar um membro da equipe)
        </label>
        <textarea
          id="project-comment-input"
          rows={3}
          value={content}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Escreva uma atualização interna para a equipe..."
          className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />

        {mentionQuery !== null && mentionCandidates.length > 0 && (
          <div className="absolute left-4 right-4 z-20 bg-[var(--background)] border border-[var(--border)] rounded-lg shadow-lg max-h-40 overflow-y-auto divide-y divide-[var(--border)]">
            {mentionCandidates.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => insertMention(m)}
                className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--muted)] flex items-center justify-between"
              >
                <span className="font-medium">{m.name}</span>
                <span className="text-[var(--muted-foreground)]">{m.email}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
          >
            <Send size={14} />
            {submitting ? "Enviando..." : "Comentar"}
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-[var(--muted-foreground)]">Carregando comentários...</p>
      ) : comments.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="Nenhum comentário interno"
          description="Use este espaço para registrar alinhamentos e menções (@) entre a equipe técnica."
        />
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isAuthor = currentUserId === comment.authorId;
            const canDelete = isAuthor || isAdminOrOwner;
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="border border-[var(--border)] rounded-xl p-4 space-y-2 bg-[var(--background)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-xs font-semibold flex items-center justify-center">
                      {initials(comment.author.name)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold">{comment.author.name}</p>
                      <p className="text-[11px] text-[var(--muted-foreground)]">
                        {new Date(comment.createdAt).toLocaleString("pt-BR")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {isAuthor && !isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(comment.id);
                          setEditingContent(comment.content);
                        }}
                        className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)]"
                        title="Editar comentário"
                      >
                        <Pencil size={13} />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(comment)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                        title="Excluir comentário"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      rows={2}
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 text-xs border border-[var(--border)] rounded-lg"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdate(comment.id)}
                        className="px-3 py-1 text-xs bg-[var(--primary)] text-white rounded-lg"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
