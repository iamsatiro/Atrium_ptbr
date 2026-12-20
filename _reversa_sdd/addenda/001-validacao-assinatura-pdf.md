# Adendo: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Cenário: `legado`

## Vigência

Vigente desde 2026-12-20.

## Resumo da entrega

Esta entrega substitui a conferência manual de assinaturas digitais do módulo `projetos` por validação criptográfica automática em modo online para documentos PDF vinculados a processos PSCIP/CBMSE, compatível com ICP-Brasil e `gov.br`. Além de verificar integridade da faixa `/ByteRange`, assinatura CMS/PKCS#7, cadeia confiável (6 raízes ICP-Brasil e 3 certificados oficiais `gov.br` / `chain-iti` embutidos), revogação online (OCSP/CRL com guarda anti-SSRF e parser DER streaming para CRLs grandes) e exigência de validade de todos os signatários, o sistema proíbe sobrescrita manual via `PATCH`, dispensa carimbo de tempo RFC 3161 (TSA) apenas quando ausente em assinaturas `GOV_BR` (mantendo-o obrigatório para `ICP-BRASIL`), oferece relatório somente leitura e pré-visualização inline segura de PDF com worker local.

Foram concluídas **20/20 ações** (`T001`–`T020`) registradas em `actions.md` e `progress.jsonl` (além de 1 registro de refinamento `corrected` para o suporte nativo `gov.br`), verificadas com `typecheck` (5/5 pacotes), `test` (67/67 testes aprovados), `build` (5/5 pacotes) e teste real com PDF assinado no `gov.br`.

## Impacto por artefato da extração

| Artefato | Seção | Tipo de impacto | Delta |
|---|---|---|---|
| `_reversa_sdd/domain.md` | `#2-catálogo-de-regras-de-negócio-implícitas` (`RN-05`) | `regra-alterada` | `RN-05` deixou de ser validação manual: `assinaturaValida` e `relatorioValidacao` passam a ser calculados exclusivamente pelo `SignatureValidatorService` (cadeia ICP-Brasil/`gov.br` embutida, OCSP/CRL online com anti-SSRF e parser DER streaming, TSA RFC 3161 obrigatório para `ICP-BRASIL` e dispensado quando ausente para `GOV_BR`, exigindo todos os signatários válidos), e `PATCH` proíbe sobrescrita manual (`400`), ver `legacy-impact.md`. |
| `_reversa_sdd/architecture.md` | `#2-módulos-e-containers` (`projetos` — API) | `componente-novo` | Adicionada a camada `apps/api/src/modules/projetos/signature/` (`trust-store`, `trust-store-bundle` com 6 raízes ICP-Brasil + 3 `gov.br`, `pdf-byte-range`, `revocation-checker` com anti-SSRF e CRL streaming, `certificate-chain`, `timestamp-verifier`, `signature-validator.service`). |
| `_reversa_sdd/architecture.md` | `#2-módulos-e-containers` (`projetos` — Web) | `componente-novo` | Adicionados `SignatureReportModal` (somente leitura, com rótulo *"Dispensado (padrão gov.br)"* para TSA ausente em `GOV_BR`), `PdfPreviewModal` (`react-pdf`/`pdfjs-dist` com worker local `/pdf.worker.min.mjs`) e filtro combinável por status de assinatura em `ProjectFilesTab`. |
| `_reversa_sdd/architecture.md` | `#2-módulos-e-containers` (`shared`) | `regra-nova` | `packages/shared/src/index.ts` passou a exportar o contrato `PdfValidationReport` v1, constantes/rótulos de origem, revogação e TSA, `ValidationErrorCode` e a guarda `isStructuredPdfReport`. |
| `_reversa_sdd/architecture.md` | `#3-integrações-externas-e-apis` (API produzida) | `delta-de-contrato-externo` | Adicionados endpoints `POST /api/projetos/:projectId/files/:fileId/revalidate` e `GET /api/projetos/:projectId/files/:fileId/preview` (`application/pdf`, `inline`, `nosniff`, `no-store`) e removidos `assinaturaValida`/`relatorioValidacao` do `PATCH` (`UpdateFileValidationDto`). |
| `_reversa_sdd/architecture.md` | `#3-integrações-externas-e-apis` (Consultas PKI externas) | `delta-de-contrato-externo` | Backend passou a realizar consultas HTTP(S) de revogação OCSP/CRL (ex.: `LCRacfGovBr.crl`) protegidas por guarda anti-SSRF (`dns.lookup`), limite de 10 MB e cache `Set<string>` em memória (cap 50). |
| `_reversa_sdd/data-dictionary.md` | `#4-módulo-projetos` (`ProjectFile`) | `delta-de-contrato-externo` | Sem alteração no schema Prisma/RLS; `ProjectFile.relatorioValidacao` (`Json?`) passou a armazenar o payload estruturado `PdfValidationReport` (`schemaVersion: 1`) mantendo fallback de leitura para registros legados. |
| `_reversa_sdd/state-machines.md` | `#3-projectfile--estado-de-assinatura-digital` | `componente-novo` | As transições para `VALIDA`/`INVALIDA`/`PENDENTE` agora são dirigidas exclusivamente pelo motor criptográfico no upload, ativação de `exigeAssinatura` ou `POST :fileId/revalidate`, sem transição manual via `PATCH`. |

## Regras sob vigilância

- `W001` — ver `_reversa_forward/001-validacao-assinatura-pdf/regression-watch.md`
- `W002` — ver `_reversa_forward/001-validacao-assinatura-pdf/regression-watch.md`
- `W003` — ver `_reversa_forward/001-validacao-assinatura-pdf/regression-watch.md`

## Fontes

- `_reversa_forward/001-validacao-assinatura-pdf/legacy-impact.md`
- `_reversa_forward/001-validacao-assinatura-pdf/regression-watch.md`
- `_reversa_forward/001-validacao-assinatura-pdf/requirements.md`
- `_reversa_forward/001-validacao-assinatura-pdf/actions.md`
- `_reversa_forward/001-validacao-assinatura-pdf/progress.jsonl`
- `_reversa_forward/001-validacao-assinatura-pdf/data-delta.md`

## Atualização 2026-12-20

Ajustes aplicados após teste real em produção (`SPK-CSR-001-014-R00-1.pdf` validado pelo Assinador Serpro):

- **Busca automática de ACs intermediárias via AIA (`caIssuers`):** `certificate-chain.ts` passou a reutilizar `safeFetchBytes` (guarda anti-SSRF, limite de 256 KB, máx. 6 fetches, profundidade 4 e cache em memória de 12 h) para baixar certificados `.crt`/`.cer`/`.p7b`/PEM ausentes no PDF (ex.: `AC SAFEWEB RFB v5`) e fechar a cadeia nas raízes ICP-Brasil/`gov.br` embutidas.
- **Carimbo de tempo (TSA) opcional/informativo para certificados vigentes:** `signature-validator.service.ts` passou a aprovar assinaturas vigentes (`withinValidityWindow = true`) sem `TIMESTAMP_MISSING` tanto para `ICP-BRASIL` quanto para `GOV_BR` (compatível com Assinador Serpro e `validar.iti.gov.br`), mantendo erro (`TIMESTAMP_INVALID`) se o token TSA estiver presente e inválido e mantendo `PENDING` se a revogação da TSA estiver indisponível. O `SignatureReportModal` exibe *"Online (Cadeia + LCR/OCSP)"* e *"Não presente (opcional)"*.
