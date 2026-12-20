# Requirements: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Pasta da extração reversa: `_reversa_sdd/`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA / DÚVIDA

## 1. Resumo executivo

Esta evolução substitui a conferência manual de assinaturas digitais do módulo de projetos por uma validação criptográfica automática em **modo estrito online** para documentos PDF (*Portable Document Format*) vinculados a processos PSCIP (*Processo de Segurança Contra Incêndio e Pânico*) submetidos ao CBMSE (*Corpo de Bombeiros Militar de Sergipe*), compatível com padrões ICP-Brasil (*Infraestrutura de Chaves Públicas Brasileira*) e gov.br. Além de exigir verificação de cadeia, revogação online e carimbo de tempo para todas as assinaturas, proíbe sobrescrita manual e oferece pré-visualização inline segura na aba de arquivos.

## 2. Contexto a partir do legado

| Fonte | Trecho relevante | Confidência |
|-------|------------------|-------------|
| `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` | `RN-01` (isolamento estrito por `organizationId`), `RN-05` (validação de assinatura atualmente manual), `RN-06` (limite de 50 MB — *Megabyte* — e bloqueio de 21 extensões proibidas) e `RN-07` (exclusão tolerante a falha no armazenamento) | 🟢 |
| `_reversa_sdd/domain.md#4-lacunas-de-domínio-para-validação-humana-` | Lacuna 1 resolvida nesta sessão: modo estrito online (LCR/OCSP e carimbo de tempo), sem sobrescrita manual e validação integral de todos os signatários | 🟢 |
| `_reversa_sdd/code-analysis.md#2-módulo-projetos-módulo-1-ativo--pscip--cbmse` | Aba de arquivos opera hoje com modal manual (status e texto JSON — *JavaScript Object Notation* — livre); entrega de arquivo sempre ocorre como anexo (`application/octet-stream`), sem pré-visualização inline | 🟢 |
| `_reversa_sdd/state-machines.md#3-projectfile--estado-de-assinatura-digital` | Estados derivados de `exigeAssinatura` e `assinaturaValida` (`NAO_EXIGIDA`, `PENDENTE`, `VALIDA`, `INVALIDA`), agora restritos ao resultado da verificação criptográfica | 🟢 |
| `_reversa_sdd/permissions.md#2-achado-crítico-de-rbac` | Controle de Acesso Baseado em Papéis (RBAC — *Role-Based Access Control*) ainda não é aplicado nos controladores; a fronteira de segurança atual é o vínculo autenticado à organização | 🟢 |
| `_reversa_sdd/data-dictionary.md#4-módulo-projetos` | Modelo `ProjectFile` já armazena `exigeAssinatura`, `assinaturaValida` e `relatorioValidacao` | 🟢 |

## 3. Personas e cenários de uso

| Persona | Objetivo | Cenário-chave |
|---------|----------|---------------|
| Responsável Técnico / Engenheiro | Confirmar que pranchas, memoriais e ofícios possuem assinaturas digitais íntegras, não revogadas e com carimbo de tempo antes do protocolo no CBMSE | Envia um arquivo PDF assinado digitalmente e confere imediatamente os signatários, o status de revogação e o carimbo de tempo no relatório somente leitura |
| Auxiliar Técnico / Operador | Organizar documentos recebidos e inspecionar conteúdo sem baixar dezenas de arquivos localmente | Abre a pré-visualização inline do PDF na aba de arquivos, navega pelas páginas e filtra os documentos com assinatura pendente ou inválida |
| Gestor / Proprietário do Escritório | Garantir conformidade documental sem risco de alteração manual indevida do veredito técnico | Filtra arquivos inválidos ou pendentes, aciona revalidação sob demanda após normalização de rede e confere o relatório imutável da verificação |

## 4. Regras de negócio novas ou alteradas

1. **RN-01:** Ao receber o envio de um arquivo PDF marcado com `exigeAssinatura = true`, o sistema executa validação criptográfica automática em **modo estrito online**, exigindo integridade da faixa de bytes assinada, assinatura criptográfica válida, cadeia raiz ICP-Brasil ou gov.br confiável, consulta online bem-sucedida de revogação via LCR (*Lista de Certificados Revogados*) ou OCSP (*Online Certificate Status Protocol*) e carimbo de tempo válido emitido por TSA (*Timestamp Authority*). 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-05`)
   - Tipo: alterada
2. **RN-02:** Arquivos que não possuam formato PDF e sejam marcados com `exigeAssinatura = true` continuam sendo armazenados normalmente, porém recebem `assinaturaValida = false` e motivo explícito de formato não suportado no `relatorioValidacao`. 🟢
   - Origem no legado: n/a
   - Tipo: nova
3. **RN-03:** O objeto estruturado `relatorioValidacao` deve registrar versão do esquema, data e hora da verificação, resultado consolidado, resumo de erro quando aplicável e lista de signatários contendo nome comum, documento CPF (*Cadastro de Pessoas Físicas*) ou CNPJ (*Cadastro Nacional da Pessoa Jurídica*) quando presente no certificado, autoridade emissora, data da assinatura, janela de validade do certificado, integridade da faixa de bytes assinada, origem classificada como `ICP-Brasil`, `gov.br` ou `Desconhecida`, status de revogação (`LCR`/`OCSP`: não revogado, revogado ou indisponível) e presença/validade do carimbo de tempo (`TSA`). 🟢
   - Origem no legado: `_reversa_sdd/data-dictionary.md#4-módulo-projetos`
   - Tipo: nova
4. **RN-04:** O isolamento estrito por `organizationId`, o limite máximo de 50 MB por arquivo e o bloqueio das 21 extensões proibidas permanecem obrigatórios tanto no envio quanto na pré-visualização inline. 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-01`, `RN-06`)
   - Tipo: alterada
5. **RN-05:** Qualquer usuário autenticado pertencente à mesma organização pode solicitar revalidação sob demanda de um arquivo já armazenado que esteja marcado com `exigeAssinatura = true`, reexecutando a verificação estrita online completa e atualizando `assinaturaValida` e `relatorioValidacao`. 🟢
   - Origem no legado: `_reversa_sdd/permissions.md#2-achado-crítico-de-rbac`
   - Tipo: nova
6. **RN-06:** O download tradicional como anexo continua disponível para todos os arquivos do projeto; a pré-visualização inline segura é oferecida exclusivamente para arquivos PDF, impedindo a renderização ativa de arquivos não-PDF no navegador. 🟢
   - Origem no legado: `_reversa_sdd/code-analysis.md#2-módulo-projetos-módulo-1-ativo--pscip--cbmse`
   - Tipo: alterada
7. **RN-07:** A sobrescrita manual de `assinaturaValida` e `relatorioValidacao` é estritamente proibida; qualquer tentativa de alterar diretamente esses campos pela interface ou por requisição direta é recusada (`400` ou `403`). Alternar `exigeAssinatura` de `false` para `true` em um arquivo já existente dispara imediatamente a validação criptográfica automática. 🟢
   - Origem no legado: `_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas` (`RN-05`)
   - Tipo: alterada
8. **RN-08:** Em arquivos PDF com múltiplos signatários, `assinaturaValida` recebe `true` **somente** quando **todas** as assinaturas presentes no documento atenderem integralmente aos critérios de integridade, cadeia confiável, não revogação (LCR/OCSP) e carimbo de tempo (TSA); se qualquer assinatura falhar em qualquer critério, o arquivo inteiro é marcado como `assinaturaValida = false`. 🟢
   - Origem no legado: n/a
   - Tipo: nova

## 5. Requisitos Funcionais

| ID | Requisito | Prioridade | Critério de aceite | Confidência |
|----|-----------|------------|--------------------|-------------|
| RF-01 | Executar validação criptográfica automática em modo estrito online durante o envio de arquivos PDF com `exigeAssinatura = true` | Must | Todo envio de PDF com `exigeAssinatura = true` retorna o registro persistido com `relatorioValidacao` preenchido e `assinaturaValida` definido (`true` ou `false`), ou `null` apenas em falha de conectividade/tempo limite com o serviço de revogação | 🟢 |
| RF-02 | Gerar e persistir relatório estruturado de validação (`relatorioValidacao`) em formato JSON padronizado | Must | O relatório gravado contém versão do esquema, data e hora em UTF-8 (*Unicode Transformation Format 8-bit*), resultado consolidado, motivo de falha quando houver e vetor de signatários com todos os campos de `RN-03`, incluindo status de revogação (LCR/OCSP) e carimbo de tempo (TSA) | 🟢 |
| RF-03 | Exibir o relatório de validação em modal somente leitura estruturada na aba de arquivos | Must | Ao abrir a validação de um arquivo, a interface web exibe indicadores claros de integridade, origem (`ICP-Brasil`, `gov.br` ou `Desconhecida`), signatários, emissor, validade, revogação e carimbo de tempo, além do botão de revalidação; não existe formulário para edição manual de status ou JSON bruto | 🟢 |
| RF-04 | Disponibilizar ação de revalidação sob demanda e bloquear sobrescrita manual direta | Must | O usuário aciona a revalidação de um arquivo existente com `exigeAssinatura = true`, o serviço reexecuta a verificação estrita online e atualiza o registro; requisições tentando gravar `assinaturaValida` ou `relatorioValidacao` diretamente são recusadas com erro `400` ou `403` | 🟢 |
| RF-05 | Fornecer fluxo autenticado de entrega inline exclusivo para arquivos PDF isolados por organização | Must | A entrega inline responde com tipo de mídia PDF e disposição inline apenas para arquivos PDF pertencentes à `organizationId` da sessão; requisições de outra organização retornam `404` e arquivos não-PDF retornam erro `400` | 🟢 |
| RF-06 | Embutir visualizador de PDF na aba de arquivos do projeto | Must | O usuário abre um arquivo PDF em modal ou painel sem sair da página do projeto, navega entre páginas, ajusta o nível de zoom e acessa atalho direto para download como anexo | 🟢 |
| RF-07 | Tratar de modo gracioso PDF sem assinatura, corrompido, protegido por senha, certificado revogado, ausência de carimbo de tempo, indisponibilidade de LCR/OCSP e arquivo não-PDF | Should | Nenhum desses casos derruba o envio ou gera erro interno `500`; o arquivo permanece acessível para download, indisponibilidade de rede resulta em `assinaturaValida = null` (Pendente) e os demais casos de reprovação resultam em `assinaturaValida = false` com mensagem legível | 🟢 |
| RF-08 | Permitir filtrar a listagem da aba de arquivos pelo estado da assinatura | Should | A interface web exibe filtros `Todas`, `Válida`, `Inválida`, `Pendente` e `Não exigida`, combináveis com o filtro existente de categoria de arquivo | 🟢 |

## 6. Requisitos Não Funcionais

| Tipo | Requisito | Evidência ou justificativa | Confidência |
|------|-----------|----------------------------|-------------|
| Desempenho | Concluir a validação automática completa de arquivos PDF de até 50 MB em até 10 segundos no caso nominal (incluindo consulta online de revogação) | Limite máximo de arquivo já fixado em 50 MB (`_reversa_sdd/domain.md#2-catálogo-de-regras-de-negócio-implícitas`, `RN-06`) | 🟡 |
| Confiabilidade | Aplicar tempo limite global de 15 segundos para a validação e timeout individual de 5 segundos por consulta externa LCR/OCSP; se exceder ou houver falha de rede, manter o arquivo salvo com `assinaturaValida = null` (Pendente) e erro de conectividade/tempo limite registrado para revalidação posterior | Evita perda de envio e travamento de requisições sem flexibilizar a aprovação estrita | 🟢 |
| Segurança | Exigir sessão autenticada e validação de `organizationId` na entrega inline e na revalidação; aplicar cabeçalho de proteção contra detecção indevida de tipo de conteúdo; prevenir SSRF (*Server-Side Request Forgery*) permitindo consultas LCR/OCSP exclusivamente para endereços HTTP (*Hypertext Transfer Protocol*) e HTTPS (*Hypertext Transfer Protocol Secure*) públicos extraídos de certificados validados contra a cadeia confiável, bloqueando faixas de rede interna e loopback | Preserva o isolamento multi-organização (`RN-01`) e evita abuso de requisições externas a partir do servidor | 🟢 |
| Observabilidade | Registrar logs estruturados contendo identificador do arquivo, duração da validação e código de erro técnico em falhas de inspeção ou consulta LCR/OCSP, sem registrar o conteúdo binário do documento nem dados pessoais sensíveis do certificado em texto aberto | Alinhado à observabilidade operacional já existente (`_reversa_sdd/domain.md#3-análise-de-logs-e-observabilidade-de-negócio`) | 🟡 |
| Compatibilidade | Funcionar em ambiente auto-hospedado com recursos modestos (processamento de memória limitada compatível com servidores domésticos de 4 GB — *Gigabyte* — de memória) | Evita exaustão de memória durante leitura de PDFs de até 50 MB (`_reversa_sdd/inventory.md#1-visão-geral`) | 🟡 |

## 7. Critérios de Aceitação

```gherkin
Cenário: RF-01 e RF-02 — Envio de PDF com assinatura digital válida no modo estrito online
  Dado um usuário autenticado em um projeto da sua organização
  Quando ele envia um arquivo PDF íntegro com assinatura ICP-Brasil ou gov.br válida, não revogada em LCR/OCSP e com carimbo de tempo TSA válido, marcando "exigeAssinatura" como verdadeiro
  Então o arquivo é armazenado no projeto
  E a validação automática é concluída em até 10 segundos
  E "assinaturaValida" é gravado como verdadeiro
  E "relatorioValidacao" contém versão do esquema, data e hora da verificação, status de revogação e validade do carimbo de tempo do signatário

Cenário: RF-01 e RF-07 — Certificado revogado ou ausência de carimbo de tempo TSA
  Dado um usuário autenticado em um projeto da sua organização
  Quando ele envia um PDF com "exigeAssinatura" verdadeiro contendo certificado revogado em LCR/OCSP ou sem carimbo de tempo TSA válido
  Então o arquivo é armazenado normalmente
  E "assinaturaValida" é gravado como falso
  E "relatorioValidacao" identifica explicitamente a revogação ou a ausência/invalidade do carimbo de tempo

Cenário: RF-01 e RF-07 — Múltiplos signatários com uma assinatura inválida
  Dado um arquivo PDF contendo duas assinaturas digitais onde apenas uma é íntegra e válida e a outra está revogada, expirada ou sem carimbo de tempo
  Quando o usuário envia esse PDF marcando "exigeAssinatura" como verdadeiro
  Então "assinaturaValida" é gravado como falso
  E "relatorioValidacao" lista os dois signatários detalhando individualmente o motivo da reprovação

Cenário: RF-07 — Indisponibilidade de rede na consulta LCR/OCSP
  Dado que o serviço externo de revogação LCR/OCSP está inacessível ou excede o timeout de 5 segundos
  Quando o usuário envia um PDF assinado com "exigeAssinatura" verdadeiro
  Então o arquivo é armazenado sem erro interno
  E "assinaturaValida" permanece nulo (estado Pendente)
  E "relatorioValidacao" registra indisponibilidade de consulta online de revogação permitindo revalidação posterior

Cenário: RF-07 — Envio de PDF sem assinatura, corrompido, protegido por senha ou arquivo não-PDF
  Dado um usuário autenticado em um projeto da sua organização
  Quando ele envia um PDF sem assinatura, um PDF corrompido, um PDF protegido por senha ou um arquivo de imagem permitido com "exigeAssinatura" verdadeiro
  Então o arquivo é armazenado e permanece disponível para download
  E "assinaturaValida" é gravado como falso
  E "relatorioValidacao" registra mensagem legível explicando a causa da reprovação

Cenário: RF-03 — Visualização estruturada somente leitura do relatório
  Dado um arquivo PDF que já passou pela validação automática
  Quando o usuário abre o modal de validação na aba de arquivos
  Então a interface web exibe o status geral, origem do certificado, nome do signatário, emissor, validade, revogação e carimbo de tempo
  E não existe controle para editar manualmente o status da assinatura nem o JSON bruto

Cenário: RF-04 — Revalidação sob demanda de arquivo armazenado
  Dado um arquivo PDF já armazenado com "exigeAssinatura" verdadeiro e status pendente ou anterior à atualização
  Quando o usuário aciona a ação "Revalidar assinatura"
  Então o sistema reprocessa o arquivo armazenado em modo estrito online
  E atualiza "assinaturaValida" e "relatorioValidacao" com nova data e hora de verificação
  E a interface web reflete o novo resultado imediatamente

Cenário: RF-04 — Recusa de sobrescrita manual e isolamento entre organizações
  Dado um usuário autenticado na organização A
  Quando ele tenta alterar diretamente "assinaturaValida" ou "relatorioValidacao" via requisição direta ou tenta revalidar um arquivo da organização B
  Então a sobrescrita manual é recusada com erro "400" ou "403" e o acesso à organização B é recusado com erro "404" sem alterar nenhum registro

Cenário: RF-05 — Entrega inline autorizada apenas para PDF da própria organização
  Dado um usuário autenticado com um arquivo PDF pertencente ao projeto da sua organização
  Quando ele solicita a visualização inline desse arquivo
  Então a resposta retorna conteúdo do tipo PDF com disposição inline e cabeçalho de proteção de tipo de conteúdo

Cenário: RF-05 — Recusa de entrega inline para arquivo não-PDF ou de outra organização
  Dado um usuário autenticado na organização A
  Quando ele solicita visualização inline de um arquivo não-PDF ou pertencente à organização B
  Então a requisição para arquivo não-PDF é recusada com "400" e a requisição para outra organização é recusada com "404"

Cenário: RF-06 — Navegação e download no visualizador embutido
  Dado um arquivo PDF de múltiplas páginas listado na aba de arquivos
  Quando o usuário clica para visualizar o arquivo
  Então o visualizador embutido abre sobre a página atual permitindo avançar e retroceder páginas, ajustar zoom e iniciar download como anexo

Cenário: RF-08 — Combinação de filtros por categoria e estado da assinatura
  Dado um projeto contendo arquivos de diferentes categorias e estados de assinatura
  Quando o usuário seleciona a categoria "PRANCHAS" e o estado de assinatura "Inválida"
  Então a listagem exibe apenas as pranchas com assinatura marcada como inválida
```

## 8. Prioridade MoSCoW

| Item | MoSCoW | Justificativa |
|------|--------|---------------|
| RF-01 | Must | Núcleo da feature: executa verificação estrita online no momento do envio |
| RF-02 | Must | Padroniza o relatório com cadeia, revogação (LCR/OCSP) e carimbo de tempo (TSA) |
| RF-03 | Must | Garante leitura clara do resultado em modo somente leitura para o engenheiro |
| RF-04 | Must | Permite revalidar pendências de rede e garante imutabilidade contra sobrescrita manual |
| RF-05 | Must | Garante entrega segura de PDF para renderização embutida com isolamento |
| RF-06 | Must | Elimina downloads repetidos durante a conferência de pranchas e ofícios |
| RF-07 | Should | Trata graciosamente falhas de arquivo e indisponibilidade temporária de LCR/OCSP |
| RF-08 | Should | Agiliza triagem de pendências antes do protocolo no CBMSE |
| Desempenho e Confiabilidade (Seção 6) | Must | Evita travamentos e perda de arquivos com timeouts claros para chamadas externas |
| Segurança (Seção 6) | Must | Protege isolamento multi-organização e previne SSRF nas consultas de revogação |
| Observabilidade e Compatibilidade (Seção 6) | Should | Facilita diagnóstico e protege ambientes auto-hospedados modestos |

## 9. Esclarecimentos

### Sessão 2026-12-20

- **Q:** Escopo da validação de certificados (ICP-Brasil / gov.br): qual nível de verificação automática o sistema deve exigir?
  **R:** Modo estrito online: exige consulta online bem-sucedida de revogação (LCR/OCSP) e carimbo de tempo (TSA) para aprovar a assinatura, além da integridade do PDF, assinatura criptográfica válida e cadeia raiz ICP-Brasil/gov.br.
- **Q:** Segurança e governança: quando a validação automática reprovar ou não reconhecer um certificado, pode haver sobrescrita manual?
  **R:** Proibir sobrescrita manual: somente o resultado da verificação criptográfica define `assinaturaValida` e `relatorioValidacao` (para corrigir, envia-se novo PDF ou aciona-se revalidação).
- **Q:** Múltiplos signatários no mesmo PDF (ex.: responsável técnico + proprietário): qual regra define `assinaturaValida = true`?
  **R:** Exigir que TODAS as assinaturas presentes no PDF estejam íntegras e válidas (se 1 de 2 estiver corrompida, revogada, expirada ou sem carimbo de tempo, o arquivo inteiro é marcado como inválido).

## 10. Lacunas

Nenhuma lacuna ou dúvida pendente após a sessão de esclarecimentos de 2026-12-20.

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-20 | Versão inicial gerada por `/reversa-requirements` | reversa |
| 2026-12-20 | Sessão de esclarecimentos integrada por `/reversa-clarify` (3 dúvidas resolvidas) | reversa |
