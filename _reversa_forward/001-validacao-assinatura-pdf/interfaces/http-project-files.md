# Contrato Externo — Endpoints HTTP de Arquivos de Projeto

> Identificador: `001-validacao-assinatura-pdf`
> Base: `apps/api/src/modules/projetos/project-files.controller.ts`
> Autenticação: `AuthGuard` (sessão + `organizationId`) e `CsrfGuard` global em mutações (`x-csrf-token`).

---

## 1. `POST /api/projetos/:projectId/files` *(alterado)*

- **Request:** `multipart/form-data`
  - `file` (obrigatório, máx. `50 MB`, extensões fora de `BLOCKED_EXTENSIONS`)
  - `categoria`: `DOCUMENTOS` | `PRANCHAS` | `OFICIOS` | `PROJETO_ANTERIOR` (padrão `DOCUMENTOS`)
  - `enviadoPor`: `INTERNO` | `CLIENTE` (padrão `INTERNO`)
  - `exigeAssinatura`: `"true"` | `"false"` (padrão `false`)
- **Comportamento alterado:** Se `exigeAssinatura === true`, após armazenar o arquivo executa `SignatureValidatorService.validate(...)` antes de persistir `ProjectFile`.
- **Response `201 Created`:** objeto `ProjectFile` completo incluindo `assinaturaValida` (`true` | `false` | `null`) e `relatorioValidacao` (`PdfValidationReport | null`).
- **Erros:** `400` (sem arquivo / extensão bloqueada / DTO inválido), `401` (sem sessão), `403` (CSRF inválido), `404` (projeto fora da org), `413` (arquivo > 50 MB).
- **Timeout:** validação limitada a **15s** global; excedendo, salva o arquivo com `assinaturaValida: null` e `errorCode: "VALIDATION_TIMEOUT"`.
- **Idempotência:** não idempotente (cada envio gera nova chave UUID).

---

## 2. `PATCH /api/projetos/:projectId/files/:fileId` *(alterado)*

- **Request (`application/json`):**
  ```json
  { "exigeAssinatura": true }
  ```
  > ⚠️ **Sobrescrita manual proibida:** enviar `assinaturaValida` ou `relatorioValidacao` falha com **`400 Bad Request`** (`property assinaturaValida should not exist`) via `ValidationPipe` global (`forbidNonWhitelisted: true`).
- **Comportamento alterado:**
  - `false → true`: dispara validação criptográfica automática imediatamente sobre o arquivo armazenado.
  - `true → false`: atualiza apenas `exigeAssinatura = false` (preserva `assinaturaValida`/`relatorioValidacao` históricos ou permite reativar depois).
- **Response `200 OK`:** objeto `ProjectFile` atualizado.
- **Erros:** `400` (campo não permitido / sobrescrita manual), `401`, `403`, `404` (projeto/arquivo fora da org).
- **Idempotência:** idempotente para o mesmo valor de `exigeAssinatura` quando já `true` (não revalida se já era `true`).

---

## 3. `POST /api/projetos/:projectId/files/:fileId/revalidate` *(novo)*

- **Request:** corpo vazio (`{}`). Exige header `x-csrf-token`.
- **Comportamento:**
  - Confirma pertencimento de projeto e arquivo à `organizationId`.
  - Se `exigeAssinatura === false`, retorna `400 Bad Request` (`"Este arquivo não exige assinatura digital"`).
  - Baixa o arquivo do `StorageProvider`, executa `SignatureValidatorService.validate(...)` em modo estrito online e atualiza `assinaturaValida` e `relatorioValidacao`.
- **Response `200 OK`:** objeto `ProjectFile` atualizado com novo `checkedAt`.
- **Erros:** `400` (`exigeAssinatura === false`), `401`, `403`, `404` (projeto/arquivo fora da org).
- **Timeout:** **15s** global (5s por chamada LCR/OCSP); em timeout/indisponibilidade retorna `200 OK` com `assinaturaValida: null` e `errorCode: "REVOCATION_UNAVAILABLE"` ou `"VALIDATION_TIMEOUT"`.
- **Idempotência:** idempotente (executa nova verificação atualizada do mesmo arquivo).

---

## 4. `GET /api/projetos/:projectId/files/:fileId/preview` *(novo)*

- **Request:** sem corpo; cookie de sessão válido.
- **Comportamento:**
  - Confirma pertencimento de projeto e arquivo à `organizationId`.
  - Verifica se a extensão de `nomeOriginal` é `.pdf` (case-insensitive); se não for, retorna `400 Bad Request` (`"Pré-visualização inline disponível apenas para arquivos PDF"`).
  - Faz streaming do `StorageProvider` com headers seguros:
    - `Content-Type: application/pdf`
    - `Content-Disposition: inline; filename="..."; filename*=UTF-8''...`
    - `X-Content-Type-Options: nosniff`
    - `Cache-Control: private, no-store`
- **Response `200 OK`:** stream binário PDF.
- **Erros:** `400` (não-PDF), `401`, `404` (projeto/arquivo fora da org ou ausente no storage).
- **Idempotência:** idempotente (somente leitura).
