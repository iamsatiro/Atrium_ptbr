# Onboarding de Testes — Feature 001 (Validação de Assinatura PDF)

> Identificador: `001-validacao-assinatura-pdf`
> Público: desenvolvedor ou engenheiro testando a feature pela primeira vez após a implementação.

## 1. Pré-requisitos

- Ambiente Satyr em execução (local via `bun run dev` com PostgreSQL ativo ou no umbrelOS na porta `8085`).
- Acesso à internet no host da API para consultas online de LCR/OCSP (modo estrito online).
- Usuário autenticado e pelo menos **1 projeto** criado em `/dashboard/projetos`.
- Amostras de teste (crie ou separe localmente):
  1. `valido.pdf` — PDF assinado com certificado **ICP-Brasil** ou **gov.br** válido, não revogado e com **carimbo de tempo (TSA)**.
  2. `sem-assinatura.pdf` — PDF comum sem nenhuma assinatura digital.
  3. `anexo.png` — imagem pequena permitida.

## 2. Roteiro de Validação Manual

### A. Upload com validação automática (`RF-01`, `RF-02`, `RF-07`)
1. Abra um projeto em `/dashboard/projetos/<id>` → aba **Arquivos**.
2. Marque **"Exige assinatura digital"**, escolha categoria `DOCUMENTOS` e envie `valido.pdf`.
   - Esperado: badge **Válida** (ou **Inválida** com motivo explícito se não possuir carimbo de tempo TSA).
3. Envie `sem-assinatura.pdf` com **"Exige assinatura digital"** marcado.
   - Esperado: upload conclui sem erro 500, badge **Inválida** e relatório indicando `NO_SIGNATURES`.
4. Envie `anexo.png` com **"Exige assinatura digital"** marcado.
   - Esperado: arquivo salvo, badge **Inválida** e motivo `UNSUPPORTED_FORMAT`.

### B. Relatório somente leitura e revalidação (`RF-03`, `RF-04`)
1. Clique no ícone de escudo (Validação) de `valido.pdf`.
   - Esperado: modal estruturado somente leitura exibindo status geral, origem (`ICP-Brasil` / `gov.br`), signatário, emissor, validade, status de revogação (`OCSP`/`CRL`) e carimbo de tempo (`TSA`). **Não** deve haver select manual nem textarea de JSON.
2. Clique em **Revalidar assinatura**.
   - Esperado: `checkedAt` atualizado com novo horário e resultado persistido ao recarregar a página.

### C. Bloqueio de sobrescrita manual (`RN-07`, `RF-04`)
Execute uma requisição `PATCH` tentando enviar `assinaturaValida` (substitua `<PROJETO>`, `<ARQUIVO>`, `<COOKIE>` e `<CSRF>`):
```bash
curl -i -X PATCH "http://localhost:3001/api/projetos/<PROJETO>/files/<ARQUIVO>" \
  -H "Content-Type: application/json" \
  -H "Cookie: better-auth.session_token=<COOKIE>; csrf-token=<CSRF>" \
  -H "x-csrf-token: <CSRF>" \
  -d '{"assinaturaValida": true}'
```
- Esperado: resposta **`400 Bad Request`** indicando que `assinaturaValida` não é permitido.

### D. Visualização inline e filtros (`RF-05`, `RF-06`, `RF-08`)
1. Clique no ícone de visualizar (olho) em um arquivo PDF.
   - Esperado: modal `PdfPreviewModal` abre embutido na página, com navegação de páginas, controles de zoom e botão de download como anexo.
2. Confirme que o botão de visualizar **não** aparece para `anexo.png` (e que chamar `GET .../preview` diretamente retorna `400`).
3. Combine o filtro de categoria (`DOCUMENTOS`) com o filtro de status (`Inválida`).
   - Esperado: lista exibe somente os arquivos que atendem aos dois filtros simultaneamente.

## 3. Testes Automatizados Esperados

```bash
bun run typecheck
bun run build
bun run test
```
Todos os testes existentes (43+) e os novos testes unitários de `apps/api/src/modules/projetos/signature/` devem passar.
