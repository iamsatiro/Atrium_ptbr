# Máquinas de Estado — Satyr

> Gerado pelo **Reversa Detective** em 2026-12-20 (`doc_level: completo`).
> Escala de confiança: 🟢 CONFIRMADO (garantido em código/schema) | 🟡 INFERIDO (fluxo natural de negócio, **não** bloqueado no backend).

---

## 1. `Project.internalStatus`

- **Valores definidos em `@atrium/shared` (`PROJECT_INTERNAL_STATUSES`):** `EM_ELABORACAO`, `REVISAO_INTERNA`, `PROTOCOLADO_CBMSE`, `EM_EXIGENCIA`, `APROVADO`, `ARQUIVADO`.
- **Padrão na criação:** `EM_ELABORACAO` (🟢 CONFIRMADO).
- **Restrição real no backend:** **Nenhuma** além de `@IsString()` + `@MaxLength(60)` — o backend aceita qualquer string e qualquer salto entre estados (🟢 CONFIRMADO em `update-project.dto.ts:33-36`).
- **Fluxo sugerido CBMSE (🟡 INFERIDO):**

```mermaid
stateDiagram-v2
    [*] --> EM_ELABORACAO
    EM_ELABORACAO --> REVISAO_INTERNA : Revisão técnica
    REVISAO_INTERNA --> EM_ELABORACAO : Ajustes internos
    REVISAO_INTERNA --> PROTOCOLADO_CBMSE : Protocolo no CBMSE
    PROTOCOLADO_CBMSE --> EM_EXIGENCIA : Notificação de exigência
    EM_EXIGENCIA --> REVISAO_INTERNA : Adequação de pranchas
    EM_EXIGENCIA --> PROTOCOLADO_CBMSE : Reanálise
    PROTOCOLADO_CBMSE --> APROVADO : Aprovação CBMSE
    APROVADO --> ARQUIVADO : Encerramento
    EM_ELABORACAO --> ARQUIVADO : Cancelamento / arquivamento
    EM_EXIGENCIA --> ARQUIVADO : Desistência
```

---

## 2. `Project.clientStatus`

- **Valores definidos em `@atrium/shared` (`PROJECT_CLIENT_STATUSES`):** `AGUARDANDO_DOCUMENTOS`, `EM_ANDAMENTO`, `EM_ANALISE_CBMSE`, `PENDENTE_CLIENTE`, `APROVADO`, `CONCLUIDO`.
- **Padrão na criação:** `EM_ANDAMENTO` (🟢 CONFIRMADO).
- **Restrição real no backend:** Desacoplado de `internalStatus`; aceita qualquer string até 60 caracteres e qualquer transição (🟢 CONFIRMADO).
- **Fluxo sugerido (🟡 INFERIDO):**

```mermaid
stateDiagram-v2
    [*] --> EM_ANDAMENTO
    [*] --> AGUARDANDO_DOCUMENTOS
    AGUARDANDO_DOCUMENTOS --> EM_ANDAMENTO : Documentos recebidos
    EM_ANDAMENTO --> PENDENTE_CLIENTE : Solicitação de pendência
    PENDENTE_CLIENTE --> EM_ANDAMENTO : Pendência sanada
    EM_ANDAMENTO --> EM_ANALISE_CBMSE : Protocolo enviado
    EM_ANALISE_CBMSE --> PENDENTE_CLIENTE : Exigência dependente do cliente
    EM_ANALISE_CBMSE --> APROVADO : Aprovado pelo CBMSE
    APROVADO --> CONCLUIDO : Entrega final / AVCB
```

---

## 3. `ProjectFile` — Estado de Assinatura Digital

Derivado da combinação de `exigeAssinatura` (`Boolean`) e `assinaturaValida` (`Boolean | null`).

- **Gatilho de entrada:** `POST /api/projetos/:projectId/files` (`assinaturaValida` sempre nasce `null`).
- **Gatilho de transição:** `PATCH /api/projetos/:projectId/files/:fileId` (atualização manual, sem máquina restritiva — qualquer transição entre `null`, `true` e `false` é permitida) (🟢 CONFIRMADO).

```mermaid
stateDiagram-v2
    [*] --> NAO_EXIGIDA : Upload com exigeAssinatura = false
    [*] --> PENDENTE : Upload com exigeAssinatura = true
    NAO_EXIGIDA --> PENDENTE : PATCH exigeAssinatura = true
    PENDENTE --> VALIDA : PATCH assinaturaValida = true
    PENDENTE --> INVALIDA : PATCH assinaturaValida = false
    INVALIDA --> PENDENTE : PATCH assinaturaValida = null
    INVALIDA --> VALIDA : PATCH assinaturaValida = true
    VALIDA --> INVALIDA : PATCH assinaturaValida = false
    VALIDA --> PENDENTE : PATCH assinaturaValida = null
```

---

## 4. `Contract.status`

- **Valores definidos em `@atrium/shared` (`CONTRACT_STATUSES`):** `RASCUNHO`, `ATIVO`, `CONCLUIDO`, `CANCELADO`.
- **Padrão na criação:** `ATIVO` (🟢 CONFIRMADO).
- **Restrição real no backend:** Validado por `@IsIn(CONTRACT_STATUSES)` em `CreateContractDto`, porém **não há endpoint `PATCH`/`DELETE`** em `ContractsController` — após criado, o contrato não muda de estado pela API (🟢 CONFIRMADO).

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO : POST status = RASCUNHO
    [*] --> ATIVO : POST (padrão)
    [*] --> CONCLUIDO : POST status = CONCLUIDO
    [*] --> CANCELADO : POST status = CANCELADO
    note right of ATIVO : Sem transições via API (sem PATCH)
```

---

## 5. `ChecklistItem.concluido`

- **Estados:** `PENDENTE` (`false`, padrão) e `CONCLUIDO` (`true`).
- **Gatilho:** `PATCH /api/projetos/:projectId/checklists/items/:itemId` (na UI, com atualização otimista e rollback automático em erro) (🟢 CONFIRMADO).

```mermaid
stateDiagram-v2
    [*] --> PENDENTE : Seed do template ou criação manual
    PENDENTE --> CONCLUIDO : Toggle concluido = true
    CONCLUIDO --> PENDENTE : Toggle concluido = false
```
