# Requirements: Fluxo de Status CBMSE e Trilha de Auditoria no Módulo de Projetos

> Identificador: `002-status-cbmse-e-auditoria`
> Data: `2026-12-20`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta evolução substitui o controle livre de estados dos projetos PSCIP (*Processo de Segurança Contra Incêndio e Pânico*) submetidos ao CBMSE (*Corpo de Bombeiros Militar de Sergipe*) por validação estrita dos valores e transições de `internalStatus` e `clientStatus`, acompanhada de uma trilha de auditoria imutável e consultável na tela de detalhes do projeto por proprietários e administradores. O objetivo é eliminar estados inválidos, dar rastreabilidade completa sobre quem alterou cada informação crítica e quando ocorreu, e atender engenheiros, operadores e gestores da organização.

> **Fora de escopo desta feature:** prazos, painéis e alertas de vencimento de AVCB (*Auto de Vistoria do Corpo de Bombeiros*) e CLCB (*Certificado de Licença do Corpo de Bombeiros*) pertencem ao futuro **Módulo 2 (Assistência Técnica)** e não serão tratados aqui.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` | `RN-01` (isolamento estrito por `organizationId`), `RN-04` (`internalStatus` e `clientStatus` independentes e sem validação de lista fechada), `RN-05` (controle de assinatura de arquivos) e `RN-14` (obrigatoriedade de isolamento de segurança em nível de linha para toda nova tabela) | 🟢 |
| `_reversa_sdd/domain.md#3-análise-de-logs-e-observabilidade-de-negócio` | Ausência de trilha de auditoria de negócio para mudanças de status, datas CBMSE, itens de checklist, arquivos e exclusões | 🔴 |
| `_reversa_sdd/domain.md#4-lacunas-de-domínio-para-validação-humana-` | Lacunas 2 (sincronização entre `internalStatus` e `clientStatus`), 3 (validação estrita de status e transições) e 6 (persistência de auditoria de negócio) — resolvidas na sessão de esclarecimentos | 🟢 |
| `_reversa_sdd/state-machines.md#1-projectinternalstatus` | Conjunto oficial de 6 valores de `internalStatus` (`EM_ELABORACAO`, `REVISAO_INTERNA`, `PROTOCOLADO_CBMSE`, `EM_EXIGENCIA`, `APROVADO`, `ARQUIVADO`) e fluxo guiado no CBMSE | 🟢 |
| `_reversa_sdd/state-machines.md#2-projectclientstatus` | Conjunto oficial de 6 valores de `clientStatus` (`AGUARDANDO_DOCUMENTOS`, `EM_ANDAMENTO`, `EM_ANALISE_CBMSE`, `PENDENTE_CLIENTE`, `APROVADO`, `CONCLUIDO`), agora sincronizado por padrão ao mudar `internalStatus` com ajuste livre posterior | 🟢 |
| `_reversa_sdd/architecture.md#4-dívidas-técnicas-catalogadas` | `DT-01` (RBAC — *Role-Based Access Control* — ainda não aplicado nas rotas dos módulos), `DT-04` (ausência de validação de status e transições) e `DT-05` (ausência de trilha de auditoria de negócio) | 🟢 |
| `_reversa_sdd/addenda/001-validacao-assinatura-pdf.md#resumo-da-entrega` | Feature 001 concluída: validação automática de assinatura digital em PDF (*Portable Document Format*) e revalidação dedicada passam a gerar eventos auditáveis | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Responsável Técnico / Engenheiro | Garantir que os projetos avancem apenas por etapas válidas do trâmite no CBMSE | Move um projeto de `REVISAO_INTERNA` para `PROTOCOLADO_CBMSE`, informa as datas de tramitação e vê o status do cliente atualizado automaticamente |
| Auxiliar Técnico / Operador | Atualizar o andamento operacional sem cometer saltos acidentais de status nem digitar estados inexistentes | Visualiza apenas as transições permitidas a partir do status atual e informa justificativa quando precisa reabrir um processo |
| Gestor / Proprietário do Escritório (`owner`/`admin`) | Auditar mudanças sensíveis em processos PSCIP, exigências, checklists, arquivos/assinaturas e eventuais reaberturas ou arquivamentos | Abre a aba **Histórico**, filtra eventos por tipo e período e confirma autor, valores anteriores e novos e justificativa |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** O campo `internalStatus` só pode assumir valores do conjunto fechado oficial (`EM_ELABORACAO`, `REVISAO_INTERNA`, `PROTOCOLADO_CBMSE`, `EM_EXIGENCIA`, `APROVADO`, `ARQUIVADO`), iniciando em `EM_ELABORACAO` na criação; qualquer valor fora da lista é rejeitado com erro de validação. 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-04`)
   - Tipo: alterada
2. **RN-02:** O campo `clientStatus` só pode assumir valores do conjunto fechado oficial (`AGUARDANDO_DOCUMENTOS`, `EM_ANDAMENTO`, `EM_ANALISE_CBMSE`, `PENDENTE_CLIENTE`, `APROVADO`, `CONCLUIDO`), iniciando em `EM_ANDAMENTO` na criação; qualquer valor fora da lista é rejeitado com erro de validação. 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-04`)
   - Tipo: alterada
3. **RN-03:** O fluxo de transições de `internalStatus` opera em modo **guiado com reabertura justificada**, bloqueando saltos fora da matriz abaixo (qualquer outra transição é rejeitada informando estado atual e destinos válidos): 🟢
   - `EM_ELABORACAO` → `REVISAO_INTERNA`, `ARQUIVADO`
   - `REVISAO_INTERNA` → `EM_ELABORACAO`, `PROTOCOLADO_CBMSE`, `ARQUIVADO`
   - `PROTOCOLADO_CBMSE` → `EM_EXIGENCIA`, `APROVADO`, `ARQUIVADO`
   - `EM_EXIGENCIA` → `REVISAO_INTERNA`, `PROTOCOLADO_CBMSE`, `ARQUIVADO`
   - `APROVADO` → `ARQUIVADO` (padrão) ou `REVISAO_INTERNA` / `EM_EXIGENCIA` (**reabertura com justificativa obrigatória de 10 a 500 caracteres**)
   - `ARQUIVADO` → `EM_ELABORACAO` / `REVISAO_INTERNA` (**reabertura com justificativa obrigatória de 10 a 500 caracteres**)
   - Origem no legado: `_reversa_sdd/state-machines.md#1-projectinternalstatus`
   - Tipo: nova
4. **RN-04:** A relação entre `internalStatus` e `clientStatus` adota **sincronização automática padrão com ajuste livre**: sempre que `internalStatus` é alterado sem que um `clientStatus` explícito diferente seja informado na mesma solicitação, `clientStatus` é atualizado automaticamente segundo o mapeamento abaixo, mantendo-se livre a sobrescrita manual (entre os 6 valores oficiais) na mesma ação ou em atualizações posteriores: 🟢
   - `EM_ELABORACAO` → `EM_ANDAMENTO`
   - `REVISAO_INTERNA` → `EM_ANDAMENTO`
   - `PROTOCOLADO_CBMSE` → `EM_ANALISE_CBMSE`
   - `EM_EXIGENCIA` → `PENDENTE_CLIENTE`
   - `APROVADO` → `APROVADO`
   - `ARQUIVADO` → `CONCLUIDO`
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-04`)
   - Tipo: alterada
5. **RN-05:** Toda alteração auditável em um projeto gera um registro imutável na trilha de auditoria contendo identificador da organização, identificador do projeto, usuário autor autenticado (identificador e nome), tipo de evento, resumo legível, valor anterior, valor novo, justificativa opcional e data/hora em Tempo Universal Coordenado (UTC — *Coordinated Universal Time*). Os registros são estritamente isolados por organização (`RN-01` do legado), não podem ser editados nem excluídos pela aplicação e cobrem **escopo completo do projeto**: 🟢
   - Mudanças de `internalStatus` e `clientStatus` (incluindo justificativa quando houver)
   - Mudanças nas datas de tramitação no CBMSE (`datasCBMSE`)
   - Operações em itens de checklist (criação, marcação/desmarcação de conclusão, edição e exclusão)
   - Eventos de arquivos e assinaturas digitais (envio, alteração de exigência de assinatura, validação/revalidação automática e exclusão)
   - Origem no legado: `_reversa_sdd/domain.md#3-análise-de-logs-e-observabilidade-de-negócio`
   - Tipo: nova
6. **RN-06:** Qualquer nova estrutura de armazenamento da trilha de auditoria deve respeitar o isolamento de segurança em nível de linha previsto no projeto (`RN-14` do legado) e não pode gravar conteúdo binário de arquivos nem dados pessoais além do necessário para identificar o autor da ação. 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-14`)
   - Tipo: nova
7. **RN-07:** A consulta à trilha de auditoria do projeto (serviço e aba **Histórico**) é restrita exclusivamente aos perfis `owner` (proprietário) e `admin` (administrador) da organização. Usuários com perfil `member` recebem erro de acesso proibido (status HTTP 403) no serviço e não visualizam a aba **Histórico** na interface. 🟢
   - Origem no legado: `_reversa_sdd/architecture.md#4-dívidas-técnicas-catalogadas` (`DT-01`)
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Validar estritamente os valores permitidos de `internalStatus` e `clientStatus` na criação e na atualização de projetos | Must | Requisições com valores fora das listas oficiais retornam erro de validação (status HTTP 400) e não alteram o projeto | 🟢 |
| RF-02 | Aplicar a matriz guiada de transições de `internalStatus` com justificativa obrigatória (10 a 500 caracteres) ao reabrir `APROVADO` ou `ARQUIVADO`, retornando mensagem clara com estado atual e destinos permitidos em caso de bloqueio | Must | Saltos inválidos retornam erro de conflito/validação com próximos estados válidos; reabertura sem justificativa válida é rejeitada (status HTTP 400); transições válidas atualizam o status e gravam a justificativa no histórico | 🟢 |
| RF-03 | Sincronizar automaticamente `clientStatus` pelo mapeamento padrão ao alterar `internalStatus` quando `clientStatus` não for explicitamente informado, permitindo ajuste manual posterior ou sobrescrita na mesma solicitação | Should | Alterar `internalStatus` para `PROTOCOLADO_CBMSE` sem informar `clientStatus` atualiza `clientStatus` para `EM_ANALISE_CBMSE`; informar `clientStatus` explícito válido preserva a escolha do usuário | 🟢 |
| RF-04 | Registrar automaticamente e de forma atômica os eventos de auditoria para mudanças de status, datas CBMSE, itens de checklist e arquivos/assinaturas digitais (envio, alteração de exigência, validação/revalidação automática e exclusão) | Must | Se a alteração principal for confirmada, o registro de auditoria existe com valores anterior e novo; se a alteração falhar, nenhum evento órfão é gravado | 🟢 |
| RF-05 | Disponibilizar consulta paginada da trilha de auditoria por projeto (padrão 20 itens por página, máximo 100), ordenada do evento mais recente ao mais antigo, com filtros por tipo de evento e intervalo de datas, restrita a `owner` e `admin` | Must | Retorna metadados de paginação, itens ordenados decrescentemente, respeita isolamento por organização (`404` para outra organização) e bloqueia `member` (`403`) | 🟢 |
| RF-06 | Exibir aba **Histórico** na tela de detalhes do projeto (visível apenas para `owner` e `admin`) com linha do tempo cronológica contendo autor, data/hora local, resumo, valores anterior e novo, justificativa (quando houver), estado vazio informativo e filtros por tipo de evento | Must | `owner`/`admin` visualizam os eventos, filtram por tipo, paginam registros e veem mensagem clara em estado vazio; `member` não visualiza a aba | 🟢 |
| RF-07 | Indicar visualmente na tela de detalhes do projeto quais transições de `internalStatus` são permitidas a partir do estado atual e solicitar justificativa (10 a 500 caracteres) ao escolher uma transição de reabertura | Should | Estados não permitidos aparecem desabilitados conforme a matriz vigente, e o envio de reabertura sem justificativa válida é impedido antes da gravação | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho | A consulta paginada do histórico de um projeto deve responder em até 500 ms para até 1.000 eventos por projeto, e a gravação do evento de auditoria deve adicionar no máximo 50 ms à operação de escrita | Preservar fluidez em ambiente modesto com 4 GB de memória RAM (*Random Access Memory*) | 🟡 |
| Segurança | Registros de auditoria são imutáveis (apenas inclusão — sem operações de edição ou exclusão expostas), estritamente isolados por organização (`404` inter-tenant) e com leitura restrita aos perfis `owner` e `admin` (`403` para `member`) | Alinhado a `RN-01`, `RN-14` e `DT-01` do legado | 🟢 |
| Confiabilidade | O registro de auditoria é gravado na mesma unidade atômica de persistência da alteração principal; falhas não deixam registros órfãos nem parciais | Garante confiabilidade jurídica e gerencial do histórico do processo | 🟢 |
| Privacidade | A trilha de auditoria não armazena conteúdo binário de arquivos nem documentos pessoais sensíveis além do identificador/nome do usuário autenticado autor da ação | Minimização de dados e redução de volume de armazenamento | 🟢 |
| Usabilidade | Datas e horários exibidos na linha do tempo utilizam o fuso local do navegador do usuário e rótulos legíveis em português brasileiro para status e tipos de evento | Consistência com o restante do módulo `projetos` | 🟢 |

## 7. Critérios de Aceitação

```gherkin
Cenário: Rejeitar valor inválido para internalStatus ou clientStatus (RF-01)
  Dado um projeto existente na organização do usuário autenticado
  Quando o usuário tenta atualizar "internalStatus" para "QUALQUER_TEXTO"
  Então a requisição é rejeitada com erro de validação (status 400)
  E o projeto mantém o status anterior sem gerar evento de auditoria

Cenário: Bloquear salto não permitido de internalStatus com mensagem orientativa (RF-02, RF-07)
  Dado um projeto no estado "EM_ELABORACAO"
  Quando o usuário tenta alterar "internalStatus" diretamente para "APROVADO"
  Então a operação é recusada informando o estado atual ("EM_ELABORACAO") e os próximos estados válidos ("REVISAO_INTERNA", "ARQUIVADO")
  E o estado do projeto permanece "EM_ELABORACAO"

Cenário: Rejeitar reabertura de projeto arquivado sem justificativa válida (RF-02, RF-07)
  Dado um projeto no estado "ARQUIVADO"
  Quando o usuário tenta alterar "internalStatus" para "REVISAO_INTERNA" sem justificativa ou com menos de 10 caracteres
  Então a operação é rejeitada com erro de validação (status 400)
  E o projeto permanece "ARQUIVADO"

Cenário: Permitir reabertura justificada e registrar no histórico (RF-02, RF-04)
  Dado um projeto no estado "ARQUIVADO"
  Quando o usuário altera "internalStatus" para "REVISAO_INTERNA" com justificativa "Novo projeto complementar solicitado pelo cliente"
  Então o projeto é atualizado para "REVISAO_INTERNA"
  E é gravado evento imutável de auditoria contendo autor, data/hora UTC, status anterior, status novo e a justificativa

Cenário: Sincronizar clientStatus por padrão e permitir sobrescrita manual (RF-03, RF-04)
  Dado um projeto em "REVISAO_INTERNA" com "clientStatus" igual a "EM_ANDAMENTO"
  Quando o usuário altera "internalStatus" para "PROTOCOLADO_CBMSE" sem informar "clientStatus"
  Então "clientStatus" é atualizado automaticamente para "EM_ANALISE_CBMSE"
  E quando posteriormente o usuário altera "clientStatus" manualmente para "PENDENTE_CLIENTE"
  Então a alteração manual é aceita e registrada na trilha de auditoria

Cenário: Registrar eventos completos de checklist e arquivos/assinaturas (RF-04)
  Dado um projeto existente
  Quando o usuário conclui um item de checklist, envia um arquivo PDF e aciona a revalidação de assinatura
  Então cada operação grava um evento imutável de auditoria no histórico do projeto com tipo, resumo e valores relevantes sem conteúdo binário

Cenário: Impedir gravação de auditoria órfã em falha de escrita (RF-04)
  Dado uma solicitação de atualização de status que falha na validação ou persistência
  Quando a operação é interrompida
  Então nenhum novo registro de auditoria é criado para o projeto

Cenário: Consultar histórico paginado e filtrado por owner/admin (RF-05, RF-06)
  Dado um projeto com 25 eventos registrados de diferentes tipos e um usuário com perfil "owner" ou "admin"
  Quando o usuário abre a aba "Histórico" filtrando por "Alteração de Status" e solicita a página 1
  Então são exibidos no máximo 20 registros ordenados do mais recente para o mais antigo
  E cada item mostra autor, data/hora local, campo alterado (antes -> depois) e justificativa quando houver

Cenário: Bloquear acesso à trilha de auditoria para perfil member (RF-05, RF-06)
  Dado um usuário autenticado com perfil "member" na mesma organização do projeto
  Quando o usuário visualiza a tela de detalhes do projeto
  Então a aba "Histórico" não é exibida
  E uma requisição direta ao serviço de histórico retorna acesso proibido (status 403)

Cenário: Isolar histórico por organização (RF-05)
  Dado um usuário autenticado com perfil "owner" pertencente à organização A
  Quando o usuário tenta consultar o histórico de um projeto pertencente à organização B
  Então a resposta indica recurso não encontrado (status 404)
  E nenhum dado da organização B é exposto

Cenário: Exibir estado vazio na aba de histórico (RF-06)
  Dado um projeto recém-criado sem eventos de alteração registrados e um usuário "owner" ou "admin"
  Quando o usuário abre a aba "Histórico"
  Então é exibida uma mensagem informativa indicando que ainda não há alterações registradas
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 | Must | Corrige diretamente a dívida `DT-04`, impedindo valores arbitrários no banco |
| RF-02 | Must | Garante coerência operacional do fluxo PSCIP/CBMSE com reabertura controlada |
| RF-03 | Should | Reduz retrabalho mantendo liberdade de ajuste do status exibido ao cliente |
| RF-04 | Must | Corrige diretamente a dívida `DT-05`, criando rastreabilidade completa do projeto |
| RF-05 | Must | Viabiliza consulta segura, paginada, isolada e restrita a `owner`/`admin` |
| RF-06 | Must | Entrega visibilidade real do histórico para gestores e administradores |
| RF-07 | Should | Melhora a experiência evitando erros de transição antes do envio |
| RNF de Segurança e Isolamento | Must | Requisitos inegociáveis de multi-tenant, RBAC da auditoria e imutabilidade |
| RNF de Desempenho | Should | Garante resposta leve em ambiente auto-hospedado modesto |

## 9. Esclarecimentos

### Sessão 2026-12-20

- **Q:** Qual nível de rigidez você quer nas transições de `internalStatus` (fluxo CBMSE)?
  **R:** Fluxo guiado com reabertura justificada — bloqueia saltos inválidos (ex.: `EM_ELABORACAO` → `APROVADO`), mas permite reabrir `APROVADO`/`ARQUIVADO` com justificativa obrigatória (10 a 500 caracteres).
- **Q:** Como `internalStatus` e `clientStatus` devem se relacionar?
  **R:** Sincronização automática padrão com ajuste livre — mudar `internalStatus` atualiza `clientStatus` pelo mapeamento padrão, mas ainda permite ajustar `clientStatus` manualmente depois (ou sobrescrever na mesma ação).
- **Q:** Quais eventos devem ser gravados na trilha de auditoria do projeto?
  **R:** Completo no projeto — status (`internalStatus`/`clientStatus`), datas CBMSE (`datasCBMSE`), itens de checklist e arquivos/assinaturas (envio, exigência, validação/revalidação e exclusão).
- **Q:** Quem pode consultar a aba **Histórico / Auditoria** do projeto?
  **R:** Apenas `owner` e `admin` da organização (`403` para `member` no serviço e aba oculta na interface).

## 10. Lacunas

> Nenhuma lacuna em aberto. Todas as dúvidas foram esclarecidas na sessão de 2026-12-20.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-20 | Versão inicial gerada por `/reversa-requirements` | reversa |
| 2026-12-20 | Sessão de esclarecimentos (`/reversa-clarify`): 4 perguntas respondidas, 0 `[DÚVIDA]` restantes | reversa |
