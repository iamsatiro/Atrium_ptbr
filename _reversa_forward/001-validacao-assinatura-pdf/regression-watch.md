# Regression Watch: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Feature: `001-validacao-assinatura-pdf`
> Âncora: `_reversa_sdd/domain.md` + `_reversa_sdd/architecture.md`

| ID | Origem (arquivo, seção) | Regra esperada após mudança | Tipo de verificação | Sinal de violação |
|---|---|---|---|---|
| W001 | `_reversa_sdd/domain.md`, Seção 2 (`RN-05`) | `assinaturaValida` e `relatorioValidacao` em `ProjectFile` são calculados exclusivamente pelo `SignatureValidatorService` (cadeia ICP-Brasil/`gov.br` embutida com fallback AIA `caIssuers`, revogação OCSP/CRL online, TSA RFC 3161 opcional/informativo quando ausente e obrigatório ser válido quando presente, e validade de todos os signatários vigentes); resultados parciais retornam `MULTIPLE_SIGNERS_FAILED` e indisponibilidade de rede mantém `null` (`PENDING`). | `redação` | Re-extração voltar a descrever validação de assinatura como manual/livre, remover busca de intermediárias via AIA `caIssuers`, aprovar TSA presente porém inválido, ou aprovar sem checar revogação, vigência ou todos os signatários. |
| W002 | `_reversa_sdd/domain.md`, Seção 2 (`RN-05`) | Ausência de campos manuais `assinaturaValida` e `relatorioValidacao` em `UpdateFileValidationDto` (`PATCH /api/projetos/:projectId/files/:fileId`) e ausência de controles de edição manual no `SignatureReportModal` (somente leitura). | `ausência` | Campos `assinaturaValida`/`relatorioValidacao` reaparecerem no DTO de `PATCH` ou inputs/textareas de edição manual voltarem a existir no modal de relatório. |
| W003 | `_reversa_sdd/domain.md`, Seção 2 (`RN-01` / `RN-05`) | Os endpoints `POST :fileId/revalidate` e `GET :fileId/preview` mantêm isolamento estrito por `organizationId`, cabeçalhos seguros no preview (`Content-Type: application/pdf`, `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`) e guarda anti-SSRF nas consultas OCSP/CRL. | `presença` | Re-extração não listar as rotas `revalidate`/`preview`, perder checagem de `organizationId`, omitir cabeçalhos de segurança ou remover bloqueio de IPs privados/loopback no `RevocationChecker`. |

## Observações

- **Trust store (`trust-store-bundle.ts` + `PKI_TRUST_STORE_DIR`):** 6 raízes ICP-Brasil (`v2, v5, v10, v11, v12, v13`) + 3 certificados oficiais `gov.br` (`chain-iti`: Raiz, Intermediária e Final v1) estão embutidos no código; `PKI_TRUST_STORE_DIR` continua suportado para certificados adicionais (ex.: futuras versões ou `chain-serpro-neosigner`).
- **Worker PDF local:** `apps/web/public/pdf.worker.min.mjs` é copiado localmente a partir de `pdfjs-dist` para evitar dependência de CDN; atualizar o arquivo ao atualizar `pdfjs-dist`/`react-pdf`.

## Histórico de re-extrações

<!-- Preenchido automaticamente em futuras execuções de /reversa -->

## Arquivadas

<!-- Watch items encerrados ou substituídos -->
