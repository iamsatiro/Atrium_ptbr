# Roadmap: Validação Automática de Assinatura Digital em PDF e Pré-Visualização Inline

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Requirements: `_reversa_forward/001-validacao-assinatura-pdf/requirements.md`
> Confidência: 🟢 CONFIRMADO, 🟡 INFERIDO, 🔴 LACUNA

## 1. Resumo da abordagem

A feature adiciona um pipeline criptográfico nativo em TypeScript sob `apps/api/src/modules/projetos/signature/` usando **`pkijs` + `asn1js` + `@peculiar/x509`** sobre WebCrypto nativo do Bun/Node. O pipeline extrai todos os blocos `/ByteRange` e `/Contents` do PDF, valida integridade dos bytes assinados, cadeia X.509 contra um bundle PEM local de raízes **ICP-Brasil** e **gov.br**, **carimbo de tempo RFC 3161 (TSA)** obrigatório e status de revogação online (**OCSP/CRL**) com proteção anti-SSRF, cache em memória de CRLs e timeouts rígidos (5s por consulta, 15s global). A sobrescrita manual é eliminada removendo `assinaturaValida` e `relatorioValidacao` de `UpdateFileValidationDto` (`forbidNonWhitelisted: true` retorna `400`). Na API, nascem `POST .../files/:fileId/revalidate` e `GET .../files/:fileId/preview`. No frontend, reaproveitam-se **`react-pdf` + `pdfjs-dist`** (já instalados) para visualização inline em modal sem enfraquecer o CSP (`frameAncestors: 'none'`), substitui-se o modal manual por relatório somente leitura e adiciona-se filtro combinável por status da assinatura.

## 2. Princípios aplicados

> `.reversa/principles.md` não está configurado neste projeto (`n/a`). Abaixo estão os invariantes confirmados do legado que a feature preserva integralmente:

| Princípio / Invariante | Como a feature se relaciona | Status |
|---|---|---|
| Isolamento multi-tenant (`organizationId`) | `preview`, `revalidate`, `upload` e `update` reutilizam `assertProjectInOrg` e filtro por `projectId` (`_reversa_sdd/domain.md#rn-01`) | respeita |
| Segurança de upload (50 MB / 21 extensões) | Mantém `TempFileInterceptor` (`0o600`, 50 MB) e `BLOCKED_EXTENSIONS` (`_reversa_sdd/domain.md#rn-06`) | respeita |
| Zero quebra de RLS (`enable-rls.spec.ts`) | Nenhuma tabela nova é adicionada ao Prisma; as 13 tabelas e 26 statements de RLS permanecem intactos | respeita |
| Multi-arch e 4 GB RAM (umbrelOS) | Pilha 100% TypeScript sem sidecar Java/C#, compatível com `linux/amd64` e `linux/arm64` (`_reversa_sdd/adrs/003-deploy-umbrelos-postgres-dedicado.md`) | respeita |

## 3. Decisões técnicas

| ID | Decisão | Justificativa | Alternativas descartadas | Confidência |
|---|---|---|---|---|
| D-01 | Adotar **`pkijs` + `asn1js` + `@peculiar/x509`** sobre WebCrypto nativo | Suporte completo a ASN.1, CMS/PKCS#7, X.509 v3, CRL, OCSP e RFC 3161 em TypeScript puro, leve para 4 GB RAM e compatível com `amd64`/`arm64` | `node-forge` (suporte limitado a PAdES/OCSP/RFC 3161); sidecar Java PDFBox/BouncyCastle (alto consumo de RAM e complexidade Docker no Umbrel) | 🟢 |
| D-02 | Manter bundle PEM de raízes **ICP-Brasil** e **gov.br** em `apps/api/src/modules/projetos/signature/trust-store/`, extensível via `PKI_TRUST_STORE_DIR` | O trust store padrão do SO/Node não inclui raízes ICP-Brasil nem gov.br; versionar localmente garante reprodutibilidade | Confiar apenas nas CAs do SO (reprovaria todo certificado brasileiro); baixar raízes em tempo de execução (superfície de ataque e instabilidade) | 🟡 |
| D-03 | Implementar guarda anti-SSRF (`dns.lookup` + bloqueio de IPs privados/loopback/link-local/CGNAT) e cache em memória de CRLs (cap 50 entradas, máx. 10 MB/CRL, TTL até `nextUpdate`) | Evita SSRF por certificado forjado e reduz latência repetitiva de downloads grandes de CRLs ICP-Brasil | Fetch direto sem validação de DNS/IP (vulnerável a SSRF); desabilitar cache (excede facilmente 10s sob uso normal) | 🟢 |
| D-04 | Remover `assinaturaValida` e `relatorioValidacao` de `UpdateFileValidationDto` | O `ValidationPipe` global já usa `whitelist: true` e `forbidNonWhitelisted: true` (`apps/api/src/main.ts:115-119`), recusando automaticamente tentativas de sobrescrita manual com `400` | Ignorar silenciosamente os campos (mascararia tentativas indevidas); checagem manual em controller (duplicação) | 🟢 |
| D-05 | Reutilizar **`react-pdf` (`^9.2.1`) + `pdfjs-dist` (`4.8.69`)** já instalados em `apps/web/package.json`, consumindo `GET .../preview` via `fetch` com cookies e worker local | Evita novas dependências no frontend, funciona em mobile e respeita `frameAncestors: ["'none'"]` do Helmet sem relaxar CSP | `<iframe>` direto (bloqueado pelo CSP atual e inconsistente no mobile); nova lib de viewer PDF (bundle redundante) | 🟢 |
| D-06 | Não alterar o schema Prisma; versionar `ProjectFile.relatorioValidacao` com tipo `PdfValidationReport` (`schemaVersion: 1`) em `packages/shared/src/index.ts` | Zero migração SQL, compatível com registros antigos e preserva RLS e `prisma db push` | Novas tabelas `signature_check` / `certificate_signer` (over-engineering para a necessidade atual) | 🟢 |
| D-07 | Em timeout (5s por consulta / 15s global) ou falha de rede LCR/OCSP, manter arquivo salvo com `assinaturaValida = null` (Pendente) e código `REVOCATION_UNAVAILABLE` / `VALIDATION_TIMEOUT` | Atende ao modo estrito online (não aprova sem confirmar revogação) sem perder o upload nem gerar erro `500` | Reprovar definitivamente como `false` (falso negativo em queda temporária); abortar upload com `500` (perda de dado) | 🟢 |

## 4. Premissas

> Nenhuma premissa pendente de `[DÚVIDA]` — todas as 3 dúvidas foram resolvidas em `/reversa-clarify` (2026-12-20).

| Premissa | Origem | Risco se errada |
|---|---|---|
| O servidor onde o Satyr roda (local ou umbrelOS) possui saída HTTP/HTTPS para os endpoints públicos de LCR/OCSP das ACs ICP-Brasil/gov.br | Decisão Q1 (`requirements.md#9-esclarecimentos`) | Em redes sem internet/bloqueadas, todos os PDFs exigindo assinatura permanecerão com status `Pendente` (`REVOCATION_UNAVAILABLE`) até liberação de saída | 🟡 |

## 5. Delta arquitetural

| Componente | Arquivo de origem no legado | Tipo de mudança | Resumo |
|---|---|---|---|
| `packages/shared` | `packages/shared/src/index.ts` | contrato-novo | Exporta tipos `PdfValidationReport`, `PdfSignerReport`, `CertificateOrigin`, `RevocationStatus`, `TimestampStatus`, `ValidationErrorCode` |
| `SignatureValidatorService` (+ parser PDF, chain, revocation, timestamp, trust-store) | `apps/api/src/modules/projetos/signature/` *(novo)* | componente-novo | Pipeline modular de extração `/ByteRange`/`/Contents`, CMS/PKCS#7, X.509, OCSP/CRL anti-SSRF e RFC 3161 TSA |
| `ProjetosModule` | `apps/api/src/modules/projetos/projetos.module.ts` | regra-alterada | Registra e provê `SignatureValidatorService` e utilitários de PKI |
| `ProjectFilesController` | `apps/api/src/modules/projetos/project-files.controller.ts` | contrato-novo / contrato-alterado | Adiciona `POST :fileId/revalidate` e `GET :fileId/preview`; mantém `upload`, `download`, `PATCH`, `DELETE` |
| `ProjectFilesService` | `apps/api/src/modules/projetos/project-files.service.ts` | regra-alterada | Aciona validação automática no `upload` e na ativação de `exigeAssinatura`; adiciona `revalidate()` e `preview()`; proíbe escrita manual |
| `UpdateFileValidationDto` | `apps/api/src/modules/projetos/dto/project-file.dto.ts` | contrato-alterado | Mantém apenas `exigeAssinatura?: boolean`, removendo `assinaturaValida` e `relatorioValidacao` |
| `apps/web/src/modules/projetos/api.ts` e `types.ts` | `apps/web/src/modules/projetos/` | contrato-alterado | Adiciona `revalidateProjectFile`, `projectFilePreviewUrl`, tipagem `PdfValidationReport` e remove campos manuais de `updateProjectFileValidation` |
| `ProjectFilesTab` | `apps/web/src/modules/projetos/components/project-files-tab.tsx` | regra-alterada | Adiciona filtro por status da assinatura (`RF-08`), botão "Visualizar" para PDF e substitui modal manual por `SignatureReportModal` + `PdfPreviewModal` |
| `SignatureReportModal` | `apps/web/src/modules/projetos/components/signature-report-modal.tsx` *(novo)* | componente-novo | Exibição somente leitura estruturada (badges, signatários, revogação, TSA) + botão "Revalidar assinatura" |
| `PdfPreviewModal` | `apps/web/src/modules/projetos/components/pdf-preview-modal.tsx` *(novo)* | componente-novo | Visualizador inline com `react-pdf`/`pdfjs-dist`, paginação, zoom e botão de download |
| Worker `pdf.worker.min.mjs` | `apps/web/public/` *(novo asset copiado de `pdfjs-dist`)* | componente-novo | Serve worker localmente sem depender de CDN externa (funciona offline na LAN/Umbrel) |

## 6. Delta no modelo de dados

- **Resumo das mudanças:** Nenhuma alteração nas tabelas PostgreSQL/Prisma nem no script RLS. Apenas padronização tipada do JSON armazenado em `ProjectFile.relatorioValidacao` (`PdfValidationReport`, `schemaVersion: 1`) e remoção de escrita manual nos DTOs.
- **Detalhe completo em:** `_reversa_forward/001-validacao-assinatura-pdf/data-delta.md`

## 7. Delta de contratos externos

| Contrato | Tipo | Arquivo de detalhe |
|---|---|---|
| Endpoints HTTP de arquivos de projeto (`POST`, `PATCH`, `revalidate`, `preview`) | HTTP REST | `_reversa_forward/001-validacao-assinatura-pdf/interfaces/http-project-files.md` |
| Consultas externas de revogação PKI (OCSP e CRL) | HTTP/HTTPS saída | `_reversa_forward/001-validacao-assinatura-pdf/interfaces/external-pki-revocation.md` |

## 8. Plano de migração

1. **Banco de dados:** nenhuma migração SQL necessária (`project_file` já contém `exigeAssinatura`, `assinaturaValida` e `relatorioValidacao`).
2. **Registros legados:** arquivos `ProjectFile` gravados antes desta feature cujo `relatorioValidacao` não possua `schemaVersion: 1` (ou seja `null`) serão exibidos no `SignatureReportModal` com aviso *"Relatório legado ou ausente — clique em Revalidar assinatura"* sem quebrar a renderização.
3. **Asset do worker PDF:** copiar `pdf.worker.min.mjs` de `node_modules/pdfjs-dist/build/` para `apps/web/public/` (ou via script de build) garantindo disponibilidade na imagem Docker unificada.
4. **Trust store inicial:** popular `apps/api/src/modules/projetos/signature/trust-store/` com os certificados raiz oficiais públicos **AC Raiz ICP-Brasil** e **gov.br** (validados por SHA-256).

## 9. Riscos e mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|---|---|---|---|
| Instabilidade ou lentidão nas LCRs/OCSP de ACs ICP-Brasil | alto | média | Timeout individual de 5s, global de 15s, cache em memória respeitando `nextUpdate` e fallback seguro para `Pendente` (`null`) com revalidação sob demanda |
| Exaustão de RAM ao validar PDFs próximos de 50 MB em host de 4 GB | alto | baixa | Leitura pontual via `fs`/buffer com descarte imediato pós-verificação e bloqueio de concorrência excessiva; limite de 10 MB por CRL em cache |
| Assinaturas gov.br ou legadas sem atributo TSA (RFC 3161) serem reprovadas | médio | alta | Comportamento exigido pelo modo estrito online (decisão Q1); exibir badge claro `Carimbo de tempo ausente (TSA)` no relatório para ação imediata do engenheiro |
| SSRF através de URL maliciosa em `AIA`/`CRLDP` de certificado não confiável | alto | baixa | Extrair/consultar URLs apenas após validação estrutural de cadeia confiável + validação DNS anti-IP privado/loopback/CGNAT + bloqueio de redirects para IPs internos |
| Worker `pdfjs-dist` falhar no build `standalone` do Next.js 15 / Docker | médio | média | Servir `pdf.worker.min.mjs` estaticamente de `apps/web/public/` (caminho `/pdf.worker.min.mjs`), testado no build de produção |

## 10. Critério de pronto

- [ ] Todas as ações do `actions.md` marcadas `[X]`
- [ ] `cross-check.md` (se executado) sem CRITICAL nem HIGH
- [ ] `regression-watch.md` gerado
- [ ] `bun run typecheck`, `bun run build` e `bun run test` passando (incluindo testes unitários do validador com fixtures sintéticas e mocks de OCSP/CRL/TSA/SSRF)
- [ ] Re-extração reversa executada e sem regressão vermelha (recomendado, não obrigatório)

## 11. Histórico de alterações

| Data | Alteração | Autor |
|------|-----------|-------|
| 2026-12-20 | Versão inicial gerada por `/reversa-plan` | reversa |
