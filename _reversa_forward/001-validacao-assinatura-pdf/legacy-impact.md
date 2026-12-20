# Legacy Impact: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Data: `2026-12-20`
> Feature: `001-validacao-assinatura-pdf`
> Âncora de legado: `_reversa_sdd/architecture.md` + `_reversa_sdd/domain.md`
> Política de edição do legado (`.reversa/reversa-config.json`): `allowLegacyEdits: true` | `allowedPaths: ["bun.lock","apps/api/**","apps/web/**","packages/shared/**","e2e/**"]`

## Mapa de Arquivos Afetados

| Arquivo afetado | Componente | Tipo | Severidade | Justificativa |
|---|---|---|---|---|
| `apps/api/package.json` | API Backend (`projetos`) | `delta-de-contrato-externo` | LOW | Adição das dependências criptográficas `pkijs`, `asn1js` e `@peculiar/x509` |
| `bun.lock` | Monorepo | `delta-de-contrato-externo` | LOW | Atualização do lockfile após adição das dependências PKI |
| `packages/shared/src/index.ts` | `shared` | `regra-nova` | MEDIUM | Exportação de `PdfValidationReport` v1, enums/labels de origem/revogação/TSA, `ValidationErrorCode` e guarda `isStructuredPdfReport` |
| `apps/api/src/modules/projetos/signature/trust-store-bundle.ts` | `projetos` (API) | `componente-novo` | MEDIUM | Bundle PEM embutido com 6 raízes oficiais AC Raiz ICP-Brasil (`v2, v5, v10, v11, v12, v13`) + 3 certificados oficiais `gov.br` (`chain-iti`: Raiz, Intermediária e Final v1) |
| `apps/api/src/modules/projetos/signature/trust-store.ts` | `projetos` (API) | `componente-novo` | MEDIUM | Carregador do trust store embutido com suporte adicional via `PKI_TRUST_STORE_DIR` e inicialização do engine WebCrypto |
| `apps/api/src/modules/projetos/signature/pdf-byte-range.ts` | `projetos` (API) | `componente-novo` | MEDIUM | Extração de todos os blocos `/ByteRange` + `/Contents` e detecção de PDF criptografado/corrompido |
| `apps/api/src/modules/projetos/signature/revocation-checker.ts` | `projetos` (API) | `componente-novo` | HIGH | Verificação online OCSP/CRL com guarda anti-SSRF via `dns.lookup`, parser DER streaming para CRLs grandes (ex.: `LCRacfGovBr.crl` 3,3 MB) e cache `Set<string>` em memória (cap 50, máx. 10 MB, timeout OCSP 5s / CRL 15s) |
| `apps/api/src/modules/projetos/signature/certificate-chain.ts` | `projetos` (API) | `componente-novo` | HIGH | Validação de cadeia X.509 ICP-Brasil/gov.br com busca automática de ACs intermediárias via extensão AIA `caIssuers` (`.crt`/`.cer`/`.p7b`/PEM, anti-SSRF + cache 12h) e extração de CPF/CNPJ via OIDs ICP-Brasil |
| `apps/api/src/modules/projetos/signature/timestamp-verifier.ts` | `projetos` (API) | `componente-novo` | HIGH | Verificação de carimbo de tempo RFC 3161 (`id-aa-signatureTimeStampToken` e `/DocTimeStamp`), cadeia e revogação da TSA |
| `apps/api/src/modules/projetos/signature/signature-validator.service.ts` | `projetos` (API) | `regra-nova` | HIGH | Orquestração do modo estrito online, exigência de validade de todos os signatários, orçamento global de 15s e log estruturado sem PII |
| `apps/api/src/modules/projetos/signature/revocation-checker.spec.ts` | `projetos` (API) | `componente-novo` | LOW | Cobertura unitária da guarda anti-SSRF e do verificador OCSP/CRL |
| `apps/api/src/modules/projetos/signature/signature-validator.service.spec.ts` | `projetos` (API) | `componente-novo` | LOW | Cobertura unitária do pipeline de validação de PDF (válida, revogada, sem TSA, múltiplos signatários, corrompido, não-PDF, timeout) |
| `apps/api/src/modules/projetos/dto/project-file.dto.ts` | `projetos` (API) | `regra-alterada` | HIGH | Remoção de `assinaturaValida` e `relatorioValidacao` de `UpdateFileValidationDto` proibindo sobrescrita manual (`PATCH` retorna `400`) |
| `apps/api/src/modules/projetos/project-files.service.ts` | `projetos` (API) | `regra-alterada` | HIGH | Integração da validação automática no upload e ativação de `exigeAssinatura`, além de `revalidate()` e `preview()` isolados por `organizationId` |
| `apps/api/src/modules/projetos/project-files.service.spec.ts` | `projetos` (API) | `componente-novo` | LOW | Cobertura unitária de `ProjectFilesService` (upload automático, bloqueio de sobrescrita, revalidação, preview e tenant isolation) |
| `apps/api/src/modules/projetos/project-files.controller.ts` | `projetos` (API) | `delta-de-contrato-externo` | HIGH | Novos endpoints `POST :fileId/revalidate` e `GET :fileId/preview` (`application/pdf`, `inline`, `nosniff`, `no-store`) |
| `apps/api/src/modules/projetos/projetos.module.ts` | `projetos` (API) | `regra-alterada` | LOW | Registro do provider `SignatureValidatorService` no módulo |
| `apps/web/public/pdf.worker.min.mjs` | Web Frontend | `componente-novo` | LOW | Worker local do `pdfjs-dist` para renderização segura sem CDN externa |
| `apps/web/src/modules/projetos/types.ts` | `projetos` (Web) | `regra-alterada` | LOW | Reexportação e tipagem de `PdfValidationReport` no cliente web |
| `apps/web/src/modules/projetos/api.ts` | `projetos` (Web) | `delta-de-contrato-externo` | MEDIUM | Adição de `revalidateProjectFile` e `projectFilePreviewUrl` |
| `apps/web/src/modules/projetos/components/signature-report-modal.tsx` | `projetos` (Web) | `componente-novo` | MEDIUM | Modal somente leitura com detalhes por signatário, origem, revogação, TSA, fallback legado e botão de revalidação |
| `apps/web/src/modules/projetos/components/pdf-preview-modal.tsx` | `projetos` (Web) | `componente-novo` | MEDIUM | Visualizador PDF inline (`react-pdf`/`pdfjs-dist`) com worker local, paginação, zoom e download |
| `apps/web/src/modules/projetos/components/project-files-tab.tsx` | `projetos` (Web) | `regra-alterada` | MEDIUM | Integração dos modais de relatório e preview PDF e filtro combinável por status da assinatura |
| `e2e/tests/projetos.e2e.ts` | Testes E2E | `regra-alterada` | LOW | Adaptação dos cenários E2E para validação automática, filtros, modal somente leitura e botão de preview |

## Diff Conceitual por Componente

- **`shared` (`packages/shared/src/index.ts`):** Passou a definir o contrato estruturado `PdfValidationReport` (versão 1), incluindo listas fechadas e rótulos `pt-BR` para origem do certificado, status de revogação, status de carimbo de tempo e códigos de erro padronizados, além da função guarda `isStructuredPdfReport` para diferenciar relatórios automáticos novos de eventuais JSONs legados.
- **`projetos` (API Backend + motor PKI):** O fluxo de `ProjectFile` deixou de depender de declaração manual do usuário. Foi introduzida uma camada dedicada em `apps/api/src/modules/projetos/signature/` responsável por extrair faixas `/ByteRange` e containers CMS/PKCS#7, validar cadeia X.509 contra raízes confiáveis (6 AC Raiz ICP-Brasil embutidas + carregamento opcional de raízes `gov.br` via `PKI_TRUST_STORE_DIR`), checar revogação online (OCSP/CRL com proteção anti-SSRF via `dns.lookup`), verificar carimbo de tempo RFC 3161 (TSA) e exigir que **todas** as assinaturas sejam válidas dentro de orçamento global de 15s. O `UpdateFileValidationDto` teve os campos manuais removidos para impedir sobrescrita via `PATCH`, e foram adicionados os endpoints `POST :fileId/revalidate` e `GET :fileId/preview` mantendo o isolamento por `organizationId`.
- **`projetos` (Frontend Web + preview PDF):** A aba de arquivos (`ProjectFilesTab`) substituiu a edição manual de status/relatório por um modal exclusivamente de leitura (`SignatureReportModal`) com suporte a fallback de registros legados e disparo de revalidação online. Também foi adicionado um visualizador inline de PDF (`PdfPreviewModal`) com worker local (`/pdf.worker.min.mjs`) e filtro combinável por status da assinatura.
- **Testes (`apps/api` e `e2e`):** Adicionados testes unitários cobrindo anti-SSRF, OCSP/CRL, pipeline criptográfico completo (incluindo múltiplos signatários, revogação, ausência de TSA e timeout) e `ProjectFilesService`; os testes E2E de `projetos` foram atualizados para refletir o badge automático, o filtro por status, a ausência de inputs manuais no modal de relatório e a ação de visualização de PDF.

## Preservadas

Regras 🟢 de `_reversa_sdd/domain.md` que permanecem intactas após a mudança:

- **RN-01** — Isolamento estrito por `organizationId` (tenant) em todas as consultas, mutações e nos novos endpoints `revalidate`/`preview`.
- **RN-02** — Geração automática de grupos/itens de checklist por `templateType` em transação atômica ao criar projeto.
- **RN-03** — Alterar `templateType` não apaga nem regenera checklists existentes.
- **RN-04** — Independência entre `internalStatus` e `clientStatus`.
- **RN-06** — Limite de upload de 50 MB, arquivo temporário `0o600` e bloqueio de 21 extensões perigosas.
- **RN-07** — Exclusão best-effort no storage antes de remover registro no banco.
- **RN-08** — Bloqueio de exclusão de cliente com projetos (`409`) e cascata de contratos quando há apenas contratos.
- **RN-09** — `Project.contractId` opcional com `onDelete: SetNull`.
- **RN-10** — Imutabilidade de contratos via API após criação.
- **RN-11** — Controle `ALLOW_SIGNUPS=false` (`403`) e resposta `207` em falha parcial no onboarding.
- **RN-12** — Escolha automática de `activeOrganizationId` (`owner` → `admin` → primeiro vínculo).
- **RN-13** — Proteção CSRF por double-submit cookie/header com retry único no frontend.
- **RN-14** — Obrigatoriedade de `ENABLE ROW LEVEL SECURITY` e `REVOKE ALL` em `enable-rls.sql` (nenhuma tabela nova foi criada).
- **RN-15** — Ausência de marcadores `TODO`/`FIXME`/`HACK`/`XXX` e de acoplamento com `@atrium/email`.

## Modificadas

- **RN-05** (`_reversa_sdd/domain.md`, seção `2. Catálogo de Regras de Negócio Implícitas`) — *Anterior:* validação manual de assinatura digital em `ProjectFile`, permitindo atualizar `assinaturaValida` e `relatorioValidacao` livremente via `PATCH /api/projetos/:projectId/files/:fileId`. *Atual:* validação automática criptográfica online (cadeia ICP-Brasil/`gov.br` embutida com busca automática de intermediárias via AIA `caIssuers`, revogação OCSP/CRL com guarda anti-SSRF e parser DER streaming para CRLs grandes, carimbo de tempo RFC 3161 TSA opcional/informativo quando ausente para certificados vigentes — mantendo erro se presente e inválido —, e obrigatoriedade de validade de todos os signatários); `PATCH` recusa sobrescrita manual de `assinaturaValida`/`relatorioValidacao` (`400`), restando apenas alteração de `exigeAssinatura`, revalidação dedicada via `POST :fileId/revalidate` e pré-visualização inline de PDF via `GET :fileId/preview`.
