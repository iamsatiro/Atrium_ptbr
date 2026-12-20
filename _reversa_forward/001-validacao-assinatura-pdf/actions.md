# Actions: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Roadmap: `_reversa_forward/001-validacao-assinatura-pdf/roadmap.md`

## Resumo

| Métrica | Valor |
|---------|-------|
| Total de ações | 20 |
| Paralelizáveis (`[//]`) | 13 |
| Maior cadeia de dependência | 9 |

> Maior cadeia: `T001 → T003 → T010 → T011 → T012 → T014 → T015 → T019 → T020`.

## Fase 1, Preparação

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T001 | Adicionar `pkijs`, `asn1js` e `@peculiar/x509` às dependências de `@atrium/api` | - | [//] | `apps/api/package.json` | 🟢 | [X] |
| T002 | Exportar tipos, constantes e guarda `isStructuredPdfReport` para `PdfValidationReport` v1 em `@atrium/shared` | - | [//] | `packages/shared/src/index.ts` | 🟢 | [X] |
| T003 | Criar bundle PEM do trust store público ICP-Brasil/gov.br e loader com suporte a `PKI_TRUST_STORE_DIR` | T001 | [//] | `apps/api/src/modules/projetos/signature/trust-store.ts` | 🟡 | [X] |
| T004 | Disponibilizar `pdf.worker.min.mjs` localmente em `apps/web/public/` a partir de `pdfjs-dist` | - | [//] | `apps/web/public/pdf.worker.min.mjs` | 🟢 | [X] |

## Fase 2, Testes

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T005 | Criar testes unitários da guarda anti-SSRF e do verificador OCSP/CRL com mocks de DNS e HTTP | T001, T002 | [//] | `apps/api/src/modules/projetos/signature/revocation-checker.spec.ts` | 🟢 | [X] |
| T006 | Criar testes unitários do pipeline de validação PDF (válida, revogada, sem TSA, múltiplos signatários, sem assinatura, corrompido, não-PDF e timeout) | T001, T002 | [//] | `apps/api/src/modules/projetos/signature/signature-validator.service.spec.ts` | 🟢 | [X] |
| T007 | Criar testes unitários de `ProjectFilesService` (validação no upload, bloqueio de sobrescrita, revalidação, preview inline PDF e isolamento por organização) | T002 | [//] | `apps/api/src/modules/projetos/project-files.service.spec.ts` | 🟢 | [X] |

## Fase 3, Núcleo

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T008 | Implementar extrator de todos os blocos `/ByteRange` e `/Contents` de PDFs (incluindo detecção de PDF criptografado ou corrompido) | T001 | [//] | `apps/api/src/modules/projetos/signature/pdf-byte-range.ts` | 🟢 | [X] |
| T009 | Implementar guarda anti-SSRF (`dns.lookup` bloqueando IPs privados/loopback/CGNAT) e verificador OCSP/CRL com cache em memória (cap 50, máx. 10 MB, timeout 5s) | T001, T005 | - | `apps/api/src/modules/projetos/signature/revocation-checker.ts` | 🟢 | [X] |
| T010 | Implementar validador de cadeia X.509 ICP-Brasil/gov.br com extração de CPF/CNPJ via OIDs ICP-Brasil | T001, T003 | [//] | `apps/api/src/modules/projetos/signature/certificate-chain.ts` | 🟢 | [X] |
| T011 | Implementar verificador de carimbo de tempo RFC 3161 (`id-aa-signatureTimeStampToken` e `/DocTimeStamp`) com validação de cadeia TSA e revogação | T001, T009, T010 | - | `apps/api/src/modules/projetos/signature/timestamp-verifier.ts` | 🟢 | [X] |
| T012 | Implementar `SignatureValidatorService` orquestrando CMS/PKCS#7, cadeia, OCSP/CRL, TSA, regra de todos os signatários (`RN-08`) e orçamento global de 15s | T002, T006, T008, T009, T010, T011 | - | `apps/api/src/modules/projetos/signature/signature-validator.service.ts` | 🟢 | [X] |
| T013 | Remover `assinaturaValida` e `relatorioValidacao` de `UpdateFileValidationDto` para proibir sobrescrita manual (`RN-07`) | T002 | [//] | `apps/api/src/modules/projetos/dto/project-file.dto.ts` | 🟢 | [X] |

## Fase 4, Integração

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T014 | Integrar `SignatureValidatorService` em `ProjectFilesService` (upload automático, ativação `exigeAssinatura`, `revalidate()`, `preview()` PDF) e registrar no `ProjetosModule` | T007, T012, T013 | - | `apps/api/src/modules/projetos/project-files.service.ts` | 🟢 | [X] |
| T015 | Adicionar rotas `POST :fileId/revalidate` e `GET :fileId/preview` (headers `application/pdf`, `inline`, `nosniff`, `no-store`) em `ProjectFilesController` | T014 | - | `apps/api/src/modules/projetos/project-files.controller.ts` | 🟢 | [X] |
| T016 | Atualizar `apps/web/src/modules/projetos/types.ts` e `api.ts` com `PdfValidationReport`, `revalidateProjectFile` e `projectFilePreviewUrl` | T002 | [//] | `apps/web/src/modules/projetos/api.ts` | 🟢 | [X] |
| T017 | Criar `SignatureReportModal` somente leitura exibindo signatários, origem, revogação, TSA, fallback de relatório legado e ação de revalidação | T016 | [//] | `apps/web/src/modules/projetos/components/signature-report-modal.tsx` | 🟢 | [X] |
| T018 | Criar `PdfPreviewModal` usando `react-pdf`/`pdfjs-dist` com worker local `/pdf.worker.min.mjs`, paginação, zoom e download | T004, T016 | [//] | `apps/web/src/modules/projetos/components/pdf-preview-modal.tsx` | 🟢 | [X] |

## Fase 5, Polimento

| ID | Descrição | Dependências | Paralelismo | Arquivo alvo | Confidência | Status |
|----|-----------|--------------|-------------|--------------|-------------|--------|
| T019 | Integrar `SignatureReportModal`, `PdfPreviewModal`, ação de visualizar PDF e filtro por status da assinatura (`RF-08`) em `ProjectFilesTab` | T015, T017, T018 | - | `apps/web/src/modules/projetos/components/project-files-tab.tsx` | 🟢 | [X] |
| T020 | Adicionar logging estruturado sem dados sensíveis em `SignatureValidatorService` e cobrir fluxos de upload/preview/filtro nos testes E2E | T015, T019 | - | `e2e/tests/projetos.e2e.ts` | 🟡 | [X] |

## Notas de execução

- **Trust store (`T003`):** 6 certificados raiz oficiais ICP-Brasil (`AC Raiz v2, v5, v10, v11, v12, v13`) **+ 3 certificados oficiais `gov.br` (`chain-iti` mantido pelo SERPRO/Demoiselle: `AC Raiz`, `AC Intermediária` e `AC Final do Governo Federal do Brasil v1`, válidos até 2033)** estão embutidos em `apps/api/src/modules/projetos/signature/trust-store-bundle.ts`. Certificados adicionais podem ser carregados em runtime via `PKI_TRUST_STORE_DIR` (arquivos `.pem`, `.crt` ou `.cer`).
- **Correção `timestamp-verifier.ts` (`T011`):** `pkijs` trata `eContentType = id-ct-TSTInfo` passando `data` diretamente para `tstInfo.verify({ data })` (conferência do `messageImprint`) e extraindo `encapContentInfo.eContent` automaticamente; ajustado para passar `toArrayBuffer(expectedTargetBytes)` e envolver `getValue()` em `new Uint8Array(...)`.
- **Refinamento `gov.br` (Opção 1 confirmada pelo usuário):**
  - **Parser DER streaming para CRLs grandes (`revocation-checker.ts`):** substitui `asn1js.fromBER` (que estourava `Maximum ASN.1 node count exceeded` na `LCRacfGovBr.crl` de 3,3 MB) por leitura TLV em streaming com verificação criptográfica via `crypto.createVerify` e cache de `Set<string>` (menor consumo de RAM no Umbrel; timeout padrão de CRL ajustado para 15s e orçamento global para 20s).
  - **Extração de CPF/CNPJ via SAN (`certificate-chain.ts`):** corrigida leitura de `otherName` (`OID 2.16.76.1.3.1`/`3`/`4`) tanto via `parsedValue` quanto `extnValue` (`OctetString` `valueHexView`).
  - **Política de TSA (Opção 1):** carimbo de tempo RFC 3161 (TSA) **dispensado para `GOV_BR` quando ausente** (padrão gratuito do `assinador.iti.br`), exibindo *"Dispensado (padrão gov.br)"* no `SignatureReportModal`, e **mantido obrigatório para `ICP-BRASIL`**.
  - **Validação real:** testado em PDF real assinado no `gov.br` (sem `trustedRoots` customizado) → `assinaturaValida: true`, `overallStatus: "VALID"`, `origin: "GOV_BR"`, `chainValid: true`, `revocationStatus: "GOOD"` (`CRL`), CPF extraído e `durationMs: 917`.
- **Verificações finais (`2026-12-20`):**
  - `bun run typecheck`: **5/5 pacotes** aprovados (`exit 0`).
  - `bun run test`: **69/69 testes** aprovados (`@atrium/database`: 29/29, `@atrium/web`: 4/4, `@atrium/api`: 36/36, `0` falhas, `exit 0`).
  - `bun run build`: **5/5 pacotes** compilados com sucesso (`Next.js 15.5.28` + `nest build`, `exit 0`).

## Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-20 | Versão inicial gerada por `/reversa-to-do` | reversa |
| 2026-12-20 | Execução concluída de `T001`–`T020` com `typecheck`, `test` (65/65) e `build` (5/5) aprovados por `/reversa-coding` | reversa |
| 2026-12-20 | Cadeia oficial `gov.br` (`chain-iti`) embutida, parser DER streaming de CRL, fix SAN CPF/CNPJ e dispensa de TSA para `GOV_BR` (Opção 1); `test` 67/67 e PDF real `gov.br` aprovado | reversa |
| 2026-12-20 | Ajuste pós-teste real (`SPK-CSR-001-014-R00-1.pdf` vs Assinador Serpro): busca automática de ACs intermediárias via AIA `caIssuers` (`.crt`/`.cer`/`.p7b`/PEM, anti-SSRF + cache) e TSA opcional/informativo para certificados vigentes; `test` 69/69 e `build` 5/5 | reversa |
