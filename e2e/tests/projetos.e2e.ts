import { expect, test } from "@playwright/test";
import { apiPost } from "./helpers";

test.describe("Módulo Projetos - PSCIP / CBMSE", () => {
  test("cria projeto com template, edita dados técnicos, marca checklist e envia arquivo", async ({
    page,
  }) => {
    const client = await apiPost<{ id: string; nome: string }>(page, "/crm/clients", {
      tipo: "PJ",
      nome: `Cliente Projeto E2E ${Date.now()}`,
    });

    const titulo = `Galpão E2E ${Date.now()}`;

    await page.goto("/dashboard/projetos");
    await page.getByRole("button", { name: /Novo Projeto/i }).click();

    await page.locator("#proj-titulo").fill(titulo);
    await page.locator("#proj-client").selectOption(client.id);
    await page.locator("#proj-template").selectOption("SIMPLIFICADO");
    await page.locator("#proj-area").fill("420");
    await page.getByRole("button", { name: /Criar Projeto/i }).click();

    await page.waitForURL(/\/dashboard\/projetos\/.+/);
    await expect(page.getByRole("heading", { name: titulo })).toBeVisible();

    // Checklist
    await page.getByRole("button", { name: /Checklist/i }).click();
    await expect(page.getByText("Documentação Básica")).toBeVisible();
    await page.getByRole("button", { name: /Marcar item como concluído/i }).first().click();
    await expect(page.getByText(/1 de/)).toBeVisible();

    // Arquivos com validação automática (PDF sem assinatura -> Inválida)
    await page.getByRole("button", { name: /Arquivos/i }).click();
    await page.getByLabel(/Exige assinatura digital/i).check();
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "memorial-teste.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test content"),
    });
    await expect(page.getByText("memorial-teste.pdf")).toBeVisible();
    await expect(page.getByText("Inválida")).toBeVisible();

    // Filtro combinável por status da assinatura (RF-08)
    await page.getByLabel("Filtrar por status da assinatura").selectOption("INVALIDA");
    await expect(page.getByText("memorial-teste.pdf")).toBeVisible();
    await page.getByLabel("Filtrar por status da assinatura").selectOption("VALIDA");
    await expect(page.getByText("memorial-teste.pdf")).not.toBeVisible();
    await page.getByLabel("Filtrar por status da assinatura").selectOption("TODAS");

    // Modal somente leitura do relatório (sem textarea/select manual)
    await page.getByTitle("Ver relatório de validação").first().click();
    await expect(page.getByRole("button", { name: /Revalidar assinatura/i })).toBeVisible();
    await expect(page.getByRole("dialog").locator("textarea")).toHaveCount(0);
    await page.getByLabel("Fechar relatório").click();

    // Botão de pré-visualização inline PDF disponível
    await expect(page.getByTitle("Visualizar PDF").first()).toBeVisible();

    await page.getByTitle("Excluir arquivo").first().click();
    await page.getByRole("dialog").getByRole("button", { name: /Excluir/i }).click();
    await expect(page.getByText("memorial-teste.pdf")).not.toBeVisible();
  });
});
