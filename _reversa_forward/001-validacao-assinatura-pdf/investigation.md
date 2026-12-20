# Investigação Técnica — Feature 001 (Validação de Assinatura Digital em PDF)

> Identificador: `001-validacao-assinatura-pdf`
> Data: `2026-12-20`
> Objetivo: fundamentar as escolhas técnicas do `roadmap.md` para validação PAdES/CMS ICP-Brasil e gov.br em modo estrito online + pré-visualização inline.

---

## 1. Anatomia de Assinaturas Digitais em PDF (PAdES / CMS / PKCS#7)

1. **Dicionários `/Type /Sig` e `/Type /DocTimeStamp`:**
   - Um PDF assinado pode conter **múltiplas** assinaturas incrementais ao longo do arquivo. Por isso o extrator não deve usar apenas o primeiro match regex — deve iterar sobre **todos** os blocos `/ByteRange [a b c d]` + `/Contents <hex>` associados a dicionários `/Sig` e `/DocTimeStamp`.
   - `/ByteRange [a b c d]` define dois trechos do arquivo (bytes `a..a+b` e `c..c+d`). O conteúdo binário concatenado é a entrada do hash (`SHA-256`/`SHA-384`/`SHA-512` conforme `DigestAlgorithm` do `SignerInfo`).
   - `/Contents <...>` contém a estrutura **CMS `ContentInfo` (`SignedData`)** codificada em DER (geralmente com padding de zeros à direita que precisa ser descartado pelo tamanho exato do ASN.1 BER/DER).
2. **Carimbo de Tempo (RFC 3161 — TSA):**
   - Pode aparecer em duas formas no PDF:
     - **Atributo não-assinado** no `SignerInfo`: OID `1.2.840.113549.1.9.16.2.14` (`id-aa-signatureTimeStampToken`), cujo `messageImprint` deve corresponder ao hash da assinatura criptográfica (`signatureValue`).
     - **Assinatura de documento `/SubFilter /ETSI.RFC3161`** (`/Type /DocTimeStamp`), cobrindo uma revisão incremental inteira do PDF.
   - A validação do TSA exige parsear o `SignedData` interno, validar `TSTInfo` (hash `messageImprint`, `genTime`), checar cadeia X.509 da TSA contra raízes confiáveis e consultar revogação (OCSP/CRL) da própria TSA no modo estrito.
3. **Verificação de Integridade e Assinaturas Incrementais:**
   - Verificar se o último `/ByteRange` cobre até o final real do arquivo (ou apenas revisões válidas de atualização incremental contendo assinatura/DSS). Qualquer alteração fora das áreas permitidas após a assinatura caracteriza adulteração (`BYTE_RANGE_MISMATCH`).

---

## 2. Padrões ICP-Brasil e gov.br

- **Cadeias Raiz:**
  - **ICP-Brasil:** Certificados públicos emitidos pelo ITI (`AC Raiz da ICP-Brasil v1` até versões vigentes como `v5`/`v10`/`v11`/`v12`/`v13`, disponíveis em repositório público oficial do ITI).
  - **gov.br (Assinatura Eletrônica Avançada/Qualificada):** Certificados emitidos pela cadeia **Autoridade Certificadora do Governo Federal do Brasil** (ex.: `AC Final do Governo Federal do Brasil` / `SERPRO`), que devem constar no trust store local para classificação de `origin: "gov.br"`.
- **OIDs ICP-Brasil em `SubjectAltName` (`OtherName`)** para extração de CPF/CNPJ:
  - `2.16.76.1.3.1` — Pessoa Física (contém data de nascimento + **CPF** nos dígitos seguintes + NIS/RG).
  - `2.16.76.1.3.3` — Pessoa Jurídica (**CNPJ** de 14 dígitos).
  - `2.16.76.1.3.4` — Responsável por Pessoa Jurídica (data de nascimento + **CPF** do representante).
  - `2.16.76.1.3.2` — Nome do responsável por PJ.
- **Revogação Online (OCSP / CRL):**
  - `Authority Information Access` (`1.3.6.1.5.5.7.1.1`) → `id-ad-ocsp` (`1.3.6.1.5.5.7.48.1`): URL HTTP/HTTPS para `POST application/ocsp-request`.
  - `CRL Distribution Points` (`2.5.29.31`): URLs HTTP/HTTPS para `GET` da lista `.crl` (DER ou PEM).
  - Estratégia recomendada: tentar **OCSP primeiro** (resposta leve e rápida); se ausente no certificado ou retornar erro/timeout, tentar **CRL** do certificado (com cache em memória até `nextUpdate`). Se nenhum método concluir com sucesso dentro de 5s por requisição, marcar `revocationStatus: "UNAVAILABLE"` → resultado geral `Pendente` (`null`).

---

## 3. Comparativo de Bibliotecas (Backend)

| Opção | Vantagens | Desvantagens | Decisão |
|---|---|---|---|
| **`pkijs` + `asn1js` + `@peculiar/x509`** | TypeScript nativo, WebCrypto embutido no Node/Bun, suporte sólido a CMS, X.509 v3, CRL, OCSP e RFC 3161; baixo uso de memória (~dezenas de MB); multi-arch sem binários nativos | Exige implementar o extrator fino de `/ByteRange`/`/Contents` e cola de validação OCSP/CRL | ✅ **Escolhida (`D-01`)** |
| `node-forge` | Pure JS simples | Manutenção lenta; suporte incompleto a OCSP, PAdES, ECDSA e RFC 3161 moderno | ❌ Descartada |
| Sidecar Java (PDFBox + BouncyCastle) ou DSS | Suporte enterprise completo a PAdES-LTA | JVM adiciona 300–600 MB de RAM e imagem Docker pesada — crítico no Umbrel de **4 GB RAM** com 7+ apps | ❌ Descartada |
| `@ninja-labs/verify-pdf` | API simples | Dependências desatualizadas e não suporta modo estrito ICP-Brasil/gov.br com OCSP/CRL/TSA | ❌ Descartada |

---

## 4. Pré-Visualização Inline de PDF no Next.js 15 Standalone

- `apps/web/package.json` já possui **`react-pdf` (`^9.2.1`)** e **`pdfjs-dist` (`4.8.69`)**.
- **Por que não usar `<iframe>`:** `apps/api/src/main.ts:94` aplica Helmet com `frameAncestors: ["'none'"]`, bloqueando embedding em iframe por padrão, além de comportamento inconsistente em navegadores móveis.
- **Worker local (sem CDN):** Configurar `pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs"` servindo o arquivo copiado de `pdfjs-dist/build/pdf.worker.min.mjs` em `apps/web/public/`. Assim o visualizador funciona mesmo em rede local (Umbrel) sem acesso a CDNs externas.
- **Carregamento autenticado:** Passar `{ url: projectFilePreviewUrl(projectId, fileId), withCredentials: true }` no componente `<Document>` (mesma origem atrás do Caddy em produção; CORS com `credentials: true` em dev).

---

## 5. Fontes de Referência

- RFC 5652 — Cryptographic Message Syntax (CMS)
- RFC 3161 — Internet X.509 Public Key Infrastructure Time-Stamp Protocol (TSP)
- RFC 6960 — X.509 Internet Public Key Infrastructure Online Certificate Status Protocol (OCSP)
- RFC 5280 — Internet X.509 Public Key Infrastructure Certificate and CRL Profile
- ETSI EN 319 142 — PAdES digital signatures
- DOC-ICP-04 / DOC-ICP-15 — Estrutura e políticas de assinatura ICP-Brasil (ITI)
- `pkijs`: https://pkijs.org/
- `@peculiar/x509`: https://peculiarventures.github.io/x509/
