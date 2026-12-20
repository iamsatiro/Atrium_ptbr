# Data Delta — Feature 001 (Validação Automática de Assinatura em PDF)

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Base de comparação: `_reversa_sdd/data-dictionary.md#4-módulo-projetos`

---

## 1. Schema Relacional (PostgreSQL / Prisma)

> **Sem alterações estruturais.** Nenhuma tabela, coluna ou índice será criado, alterado ou removido em `packages/database/prisma/schema.prisma`. As 13 tabelas e os 26 statements de RLS em `packages/database/rls/enable-rls.sql` permanecem intactos.

Campos já existentes reutilizados em `ProjectFile` (`project_file`):

| Campo | Tipo Prisma | Uso antes | Uso após Feature 001 |
|---|---|---|---|
| `exigeAssinatura` | `Boolean` | Flag informativa | Dispara validação automática no `upload` e ao alternar `false → true` no `PATCH` |
| `assinaturaValida` | `Boolean?` | Escrita manual via `PATCH` | Escrita **exclusivamente** pelo `SignatureValidatorService` (`true` = todas válidas, `false` = reprovada, `null` = pendente/rede indisponível) |
| `relatorioValidacao` | `Json?` | JSON livre digitado pelo usuário | Payload tipado `PdfValidationReport` (`schemaVersion: 1`) gerado automaticamente |

---

## 2. Novo Contrato JSON em `packages/shared/src/index.ts`

```ts
export const CERTIFICATE_ORIGINS = [
  "ICP-BRASIL",
  "GOV_BR",
  "DESCONHECIDA",
] as const;
export type CertificateOrigin = (typeof CERTIFICATE_ORIGINS)[number];

export const REVOCATION_STATUSES = [
  "GOOD",        // Não revogado (confirmado via OCSP ou CRL)
  "REVOKED",     // Revogado segundo OCSP ou CRL
  "UNAVAILABLE", // Falha de rede / timeout na consulta online
  "NOT_CHECKED", // Não consultado (ex.: cadeia não confiável ou formato inválido)
] as const;
export type RevocationStatus = (typeof REVOCATION_STATUSES)[number];

export const TIMESTAMP_STATUSES = [
  "VALID",       // RFC 3161 presente, íntegro, TSA confiável e não revogada
  "INVALID",     // Presente mas inválido, expirado ou cadeia TSA não confiável
  "MISSING",     // Assinatura sem carimbo de tempo RFC 3161
  "UNAVAILABLE", // Não foi possível confirmar revogação da TSA (rede/timeout)
] as const;
export type TimestampStatus = (typeof TIMESTAMP_STATUSES)[number];

export type ValidationErrorCode =
  | "UNSUPPORTED_FORMAT"
  | "NO_SIGNATURES"
  | "CORRUPTED_PDF"
  | "ENCRYPTED_PDF"
  | "BYTE_RANGE_MISMATCH"
  | "INVALID_CRYPTO_SIGNATURE"
  | "UNTRUSTED_CHAIN"
  | "CERTIFICATE_EXPIRED"
  | "CERTIFICATE_REVOKED"
  | "REVOCATION_UNAVAILABLE"
  | "TIMESTAMP_MISSING"
  | "TIMESTAMP_INVALID"
  | "VALIDATION_TIMEOUT"
  | "MULTIPLE_SIGNERS_FAILED";

export interface PdfSignerReport {
  index: number;
  commonName: string;
  document?: string | null;       // CPF ou CNPJ extraído via OID ICP-Brasil, se presente
  issuer: string;
  serialNumber: string;
  origin: CertificateOrigin;
  signedAt?: string | null;       // ISO 8601
  validFrom: string;              // ISO 8601
  validTo: string;                // ISO 8601
  byteRangeIntact: boolean;
  cryptoValid: boolean;
  chainValid: boolean;
  withinValidityWindow: boolean;
  revocationStatus: RevocationStatus;
  revocationMethod?: "OCSP" | "CRL" | null;
  revocationCheckedAt?: string | null;
  revocationDetails?: string | null;
  timestampStatus: TimestampStatus;
  timestampTime?: string | null;  // ISO 8601 (genTime do TSTInfo)
  timestampAuthority?: string | null;
  signatureValid: boolean;
  errors: { code: ValidationErrorCode; message: string }[];
}

export interface PdfValidationReport {
  schemaVersion: 1;
  mode: "STRICT_ONLINE";
  checkedAt: string;              // ISO 8601
  durationMs: number;
  overallStatus: "VALID" | "INVALID" | "PENDING";
  totalSignatures: number;
  validSignatures: number;
  errorCode?: ValidationErrorCode | null;
  summary: string;
  signers: PdfSignerReport[];
}
```

---

## 3. Diff de DTOs (`apps/api/src/modules/projetos/dto/project-file.dto.ts`)

| DTO | Campo | Antes | Depois |
|---|---|---|---|
| `UploadProjectFileDto` | `categoria`, `enviadoPor`, `exigeAssinatura` | Opcionais | Sem alteração |
| `UpdateFileValidationDto` | `exigeAssinatura` | Opcional (`boolean`) | Mantido |
| `UpdateFileValidationDto` | `assinaturaValida` | Opcional (`boolean \| null`) | **REMOVIDO** (rejeitado com `400` pelo `ValidationPipe`) |
| `UpdateFileValidationDto` | `relatorioValidacao` | Opcional (`object \| null`) | **REMOVIDO** (rejeitado com `400` pelo `ValidationPipe`) |

---

## 4. Compatibilidade Retroativa

Registros `ProjectFile` antigos podem conter:
- `relatorioValidacao: null` (nunca validado) → exibir estado `Pendente` / botão **Revalidar assinatura**.
- `relatorioValidacao` sem `schemaVersion === 1` (JSON livre digitado antes desta feature) → helper `isStructuredPdfReport(obj)` detecta formato legado e exibe aviso *"Relatório legado — acione Revalidar assinatura para gerar verificação automática"*.
