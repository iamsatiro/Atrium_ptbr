"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  CLIENT_CONTACT_ROLES,
  CLIENT_CONTACT_ROLE_LABELS,
  CLIENT_TYPES,
  CLIENT_TYPE_LABELS,
  type ClientContactRoleValue,
} from "@atrium/shared";
import { useToast } from "@/core";
import { createClient, updateClient } from "../api";
import type { Client, ClientContactInput } from "../types";

interface ClientFormModalProps {
  open: boolean;
  client?: Client | null;
  onClose: () => void;
  onSaved: (client: Client) => void;
}

export function ClientFormModal({
  open,
  client,
  onClose,
  onSaved,
}: ClientFormModalProps) {
  const toast = useToast();
  const isEditing = Boolean(client);

  const [tipo, setTipo] = useState("PJ");
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [cep, setCep] = useState("");
  const [logradouro, setLogradouro] = useState("");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [bairro, setBairro] = useState("");
  const [responsavelNome, setResponsavelNome] = useState("");
  const [responsavelCargo, setResponsavelCargo] = useState("");
  const [responsavelEmail, setResponsavelEmail] = useState("");
  const [responsavelTelefone, setResponsavelTelefone] = useState("");
  const [contacts, setContacts] = useState<ClientContactInput[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTipo(client?.tipo ?? "PJ");
    setNome(client?.nome ?? "");
    setCnpj(client?.cnpj ?? "");
    setCep(client?.cep ?? "");
    setLogradouro(client?.logradouro ?? "");
    setNumero(client?.numero ?? "");
    setComplemento(client?.complemento ?? "");
    setBairro(client?.bairro ?? "");
    setResponsavelNome(client?.responsavelNome ?? "");
    setResponsavelCargo(client?.responsavelCargo ?? "");
    setResponsavelEmail(client?.responsavelEmail ?? "");
    setResponsavelTelefone(client?.responsavelTelefone ?? "");
    setContacts(
      (client?.contacts ?? []).map((c) => ({
        role: c.role,
        name: c.name,
        email: c.email ?? "",
        phone: c.phone ?? "",
      })),
    );
  }, [open, client]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    const nonEmptyContacts = contacts.filter(
      (c) => c.name.trim() || c.email?.trim() || c.phone?.trim(),
    );
    if (nonEmptyContacts.some((c) => !c.name.trim())) {
      toast.error("Informe o nome de todos os contatos adicionais preenchidos.");
      return;
    }
    setSaving(true);
    try {
      const optionalVal = (v: string) =>
        isEditing ? v.trim() : v.trim() || undefined;
      const payload = {
        tipo,
        nome: nome.trim(),
        cnpj: optionalVal(cnpj),
        cep: optionalVal(cep),
        logradouro: optionalVal(logradouro),
        numero: optionalVal(numero),
        complemento: optionalVal(complemento),
        bairro: optionalVal(bairro),
        responsavelNome: optionalVal(responsavelNome),
        responsavelCargo: optionalVal(responsavelCargo),
        responsavelEmail: optionalVal(responsavelEmail),
        responsavelTelefone: optionalVal(responsavelTelefone),
        contacts: nonEmptyContacts.map((c) => ({
          role: c.role,
          name: c.name.trim(),
          email: c.email?.trim() || undefined,
          phone: c.phone?.trim() || undefined,
        })),
      };
      const saved = client
        ? await updateClient(client.id, payload)
        : await createClient(payload);
      toast.success(isEditing ? "Cliente atualizado!" : "Cliente criado!");
      onSaved(saved);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao salvar cliente");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--background)] border border-[var(--border)] rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <h2 className="text-base font-semibold">
            {isEditing ? "Editar Cliente" : "Novo Cliente"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--muted)]"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="client-tipo" className="text-xs font-medium">
                Tipo
              </label>
              <select
                id="client-tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                {CLIENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {CLIENT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="client-cnpj" className="text-xs font-medium">
                {tipo === "PF" ? "CPF" : "CNPJ"}
              </label>
              <input
                id="client-cnpj"
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder={tipo === "PF" ? "000.000.000-00" : "00.000.000/0001-00"}
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="client-nome" className="text-xs font-medium">
              Nome / Razão Social *
            </label>
            <input
              id="client-nome"
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Condomínio Residencial Sol"
              className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="client-cep" className="text-xs font-medium">
                CEP
              </label>
              <input
                id="client-cep"
                type="text"
                value={cep}
                onChange={(e) => setCep(e.target.value)}
                placeholder="49000-000"
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="client-logradouro" className="text-xs font-medium">
                Logradouro
              </label>
              <input
                id="client-logradouro"
                type="text"
                value={logradouro}
                onChange={(e) => setLogradouro(e.target.value)}
                placeholder="Rua, Avenida..."
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="client-numero" className="text-xs font-medium">
                Número
              </label>
              <input
                id="client-numero"
                type="text"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="123"
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="client-complemento" className="text-xs font-medium">
                Complemento
              </label>
              <input
                id="client-complemento"
                type="text"
                value={complemento}
                onChange={(e) => setComplemento(e.target.value)}
                placeholder="Sala, Bloco..."
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="client-bairro" className="text-xs font-medium">
                Bairro
              </label>
              <input
                id="client-bairro"
                type="text"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                placeholder="Centro"
                className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border)] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Responsável
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="client-resp-nome" className="text-xs font-medium">
                  Nome do Responsável
                </label>
                <input
                  id="client-resp-nome"
                  type="text"
                  value={responsavelNome}
                  onChange={(e) => setResponsavelNome(e.target.value)}
                  placeholder="Ex: Maria Silva"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="client-resp-cargo" className="text-xs font-medium">
                  Cargo
                </label>
                <input
                  id="client-resp-cargo"
                  type="text"
                  value={responsavelCargo}
                  onChange={(e) => setResponsavelCargo(e.target.value)}
                  placeholder="Ex: Síndico, Gerente Predial"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="client-resp-email" className="text-xs font-medium">
                  E-mail
                </label>
                <input
                  id="client-resp-email"
                  type="email"
                  value={responsavelEmail}
                  onChange={(e) => setResponsavelEmail(e.target.value)}
                  placeholder="responsavel@empresa.com"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="client-resp-tel" className="text-xs font-medium">
                  Telefone
                </label>
                <input
                  id="client-resp-tel"
                  type="text"
                  value={responsavelTelefone}
                  onChange={(e) => setResponsavelTelefone(e.target.value)}
                  placeholder="(79) 99999-0000"
                  className="w-full px-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Contatos Adicionais
              </h3>
              <button
                type="button"
                onClick={() =>
                  setContacts((prev) => [
                    ...prev,
                    { role: "SUPERVISOR", name: "", email: "", phone: "" },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline"
              >
                <Plus size={14} />
                Adicionar contato
              </button>
            </div>

            {contacts.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Nenhum contato adicional (Supervisor, Encarregado, Procurador).
              </p>
            ) : (
              <div className="space-y-2.5">
                {contacts.map((contact, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg border border-[var(--border)] bg-[var(--muted)]/20 items-center"
                  >
                    <select
                      aria-label={`Função do contato ${idx + 1}`}
                      value={contact.role}
                      onChange={(e) => {
                        const role = e.target.value as ClientContactRoleValue;
                        setContacts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, role } : item)),
                        );
                      }}
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    >
                      {CLIENT_CONTACT_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {CLIENT_CONTACT_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={contact.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContacts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: val } : item)),
                        );
                      }}
                      placeholder="Nome *"
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                    <input
                      type="email"
                      value={contact.email ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setContacts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, email: val } : item)),
                        );
                      }}
                      placeholder="E-mail"
                      className="sm:col-span-3 px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                    <div className="sm:col-span-3 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={contact.phone ?? ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setContacts((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, phone: val } : item)),
                          );
                        }}
                        placeholder="Telefone"
                        className="w-full px-2.5 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setContacts((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--muted-foreground)] hover:text-red-600 shrink-0"
                        title="Remover contato"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-[var(--border)] rounded-lg hover:bg-[var(--muted)] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm bg-[var(--primary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving ? "Salvando..." : isEditing ? "Salvar alterações" : "Criar cliente"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
