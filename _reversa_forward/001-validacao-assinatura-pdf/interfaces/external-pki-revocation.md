# Contrato Externo — Consultas Online de Revogação PKI (OCSP e CRL)

> Identificador: `001-validacao-assinatura-pdf`
> Componente cliente: `apps/api/src/modules/projetos/signature/revocation-checker.ts`
> Direção: saída HTTP/HTTPS do backend Satyr para servidores públicos das Autoridades Certificadoras (ICP-Brasil / gov.br).

---

## 1. Política de Rede e Prevenção contra SSRF

Antes de qualquer requisição externa para uma URL extraída de certificado (`AIA`/`CRLDP`):
1. Aceitar somente esquemas **`http:`** e **`https:`** (recusar `file:`, `ftp:`, `data:`, etc.).
2. Executar `dns.lookup(hostname, { all: true })` e **rejeitar** qualquer IP pertencente às faixas:
   - IPv4 loopback (`127.0.0.0/8`), privadas (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local (`169.254.0.0/16`), CGNAT (`100.64.0.0/10`), multicast/reservado (`>= 224.0.0.0`) e `0.0.0.0/8`.
   - IPv6 loopback (`::1`), unspecified (`::`), unique local (`fc00::/7`), link-local (`fe80::/10`) e IPv4-mapped contendo endereço bloqueado.
3. Desabilitar redirects automáticos (`redirect: "manual"`): se receber `301`/`302`/`307`/`308`, revalidar o `Location` contra as mesmas regras (máximo **2** redirects).
4. **Só consultar URLs extraídas de certificados cuja cadeia já foi validada** até uma raiz confiável do trust store (`ICP-Brasil` ou `gov.br`).

---

## 2. Consulta OCSP (Prioritária)

- **URL:** extensão `Authority Information Access` (`1.3.6.1.5.5.7.1.1`) → `id-ad-ocsp` (`1.3.6.1.5.5.7.48.1`).
- **Método / Headers:**
  - `POST <ocspUrl>`
  - `Content-Type: application/ocsp-request`
  - `Accept: application/ocsp-response`
- **Corpo:** `OCSPRequest` ASN.1 DER contendo `CertID` (SHA-1 ou SHA-256) do certificado avaliado e hash do emissor.
- **Response esperada:** `200 OK`, `application/ocsp-response`, máx. `1 MB`.
- **Interpretação:**
  - `good` → `revocationStatus: "GOOD"`, `revocationMethod: "OCSP"`.
  - `revoked` → `revocationStatus: "REVOKED"`, registra `revocationTime` e motivo.
  - `unknown`, status HTTP erro, assinatura OCSP inválida ou timeout → fallback para CRL.
- **Timeout:** **5.000 ms** (`AbortSignal.timeout(5000)`).

---

## 3. Consulta CRL (Fallback quando OCSP ausente ou indisponível)

- **URL:** extensão `CRL Distribution Points` (`2.5.29.31`), preferindo entradas HTTP/HTTPS.
- **Método:** `GET <crlUrl>`.
- **Response esperada:** `200 OK`, corpo binário DER ou PEM, limite rígido de **10 MB** (abortar streaming se ultrapassar).
- **Verificação:** validar assinatura da CRL usando a chave pública do emissor e checar se o `serialNumber` do certificado está presente na lista.
- **Cache em memória:**
  - Chave: `crlUrl`.
  - Cap: **50 entradas** (evicção LRU ou por expiração).
  - TTL: até `nextUpdate` da própria CRL (limitado a no máximo 6 horas, e mínimo 5 minutos).
- **Timeout:** **5.000 ms** (`AbortSignal.timeout(5000)`).

---

## 4. Timeout Global e Tratamento de Falhas

- Todo o processo de validação de um arquivo (parse + cadeia + OCSP/CRL de cada signatário + TSA) compartilha um orçamento máximo de **15.000 ms**.
- Se OCSP e CRL falharem por rede/timeout → `revocationStatus: "UNAVAILABLE"` → `overallStatus: "PENDING"`, `assinaturaValida: null`, `errorCode: "REVOCATION_UNAVAILABLE"` (ou `"VALIDATION_TIMEOUT"` se o relógio global de 15s expirar).
- Falhas são logadas apenas com `{ fileId, durationMs, errorCode }` (sem payload binário nem dados pessoais do certificado).
