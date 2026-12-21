"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2, Upload, Users } from "lucide-react";
import {
  Badge,
  EmptyState,
  TableSkeleton,
  formatCNPJ,
  formatDate,
  useConfirm,
  useToast,
} from "@/core";
import { deleteClient, listClients } from "../api";
import type { Client } from "../types";
import { ClientFormModal } from "./client-form-modal";
import { CrmActivitiesTab } from "./crm-activities-tab";
import { CrmLeadsTab } from "./crm-leads-tab";
import { CrmPipelineTab } from "./crm-pipeline-tab";
import { ImportClientsModal } from "./import-clients-modal";

type CrmTab = "clients" | "leads" | "pipeline" | "activities";

export function ClientsView() {
  const toast = useToast();
  const confirm = useConfirm();

  const [activeTab, setActiveTab] = useState<CrmTab>("clients");
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);

  const load = useCallback(
    async (query = "") => {
      setLoading(true);
      try {
        const data = await listClients(query);
        setClients(data);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Erro ao carregar clientes");
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(search);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, load]);

  const handleDelete = async (client: Client) => {
    const ok = await confirm({
      title: "Excluir cliente",
      message: `Tem certeza que deseja excluir "${client.nome}"?`,
      confirmLabel: "Excluir",
      variant: "danger",
    });
    if (!ok) return;

    try {
      await deleteClient(client.id);
      setClients((prev) => prev.filter((c) => c.id !== client.id));
      toast.success("Cliente excluído.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao excluir cliente");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CRM</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">
            Clientes (Contas), Leads, Pipeline de Oportunidades e Atividades comerciais.
          </p>
        </div>
        {activeTab === "clients" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 border border-[var(--border)] rounded-lg text-sm font-medium hover:bg-[var(--muted)] transition-colors"
            >
              <Upload size={16} />
              Importar em Lote (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              Novo Cliente
            </button>
          </div>
        )}
      </div>

      <div className="border-b border-[var(--border)] flex gap-2 overflow-x-auto">
        {(
          [
            { key: "clients", label: "Clientes (Contas)" },
            { key: "leads", label: "Leads" },
            { key: "pipeline", label: "Pipeline (Kanban)" },
            { key: "activities", label: "Atividades" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === t.key
                ? "border-[var(--primary)] text-[var(--primary)]"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "leads" ? (
        <CrmLeadsTab onConverted={() => void load(search)} />
      ) : activeTab === "pipeline" ? (
        <CrmPipelineTab />
      ) : activeTab === "activities" ? (
        <CrmActivitiesTab />
      ) : (
        <>

      <div className="relative max-w-sm">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou CNPJ..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum cliente encontrado"
          description={
            search
              ? "Tente ajustar o termo de busca."
              : "Cadastre seu primeiro cliente para criar projetos PSCIP."
          }
          action={
            !search && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90"
              >
                Cadastrar Cliente
              </button>
            )
          }
        />
      ) : (
        <div className="border border-[var(--border)] rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--muted)]/60 border-b border-[var(--border)] text-left text-xs text-[var(--muted-foreground)]">
              <tr>
                <th className="py-3 px-4 font-medium">Nome</th>
                <th className="py-3 px-4 font-medium">Tipo</th>
                <th className="py-3 px-4 font-medium">CNPJ / CPF</th>
                <th className="py-3 px-4 font-medium">Endereço</th>
                <th className="py-3 px-4 font-medium text-center">Projetos</th>
                <th className="py-3 px-4 font-medium">Criado em</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {clients.map((client) => {
                const endereco = [
                  client.logradouro,
                  client.numero,
                  client.bairro,
                ]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <tr key={client.id} className="hover:bg-[var(--muted)]/30 transition-colors">
                    <td className="py-3 px-4 font-medium">{client.nome}</td>
                    <td className="py-3 px-4">
                      <Badge variant={client.tipo === "PJ" ? "info" : "muted"}>
                        {client.tipo}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--muted-foreground)]">
                      {formatCNPJ(client.cnpj)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--muted-foreground)] max-w-xs truncate">
                      {endereco || "—"}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant="default">{client._count?.projects ?? 0}</Badge>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--muted-foreground)]">
                      {formatDate(client.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(client);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                          title="Editar cliente"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(client)}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600"
                          title="Excluir cliente"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ClientFormModal
        open={modalOpen}
        client={editing}
        onClose={() => setModalOpen(false)}
        onSaved={() => void load(search)}
      />

      <ImportClientsModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void load(search)}
      />
        </>
      )}
    </div>
  );
}
