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

    // Arquivos
    await page.getByRole("button", { name: /Arquivos/i }).click();
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "memorial-teste.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 test content"),
    });
    await expect(page.getByText("memorial-teste.pdf")).toBeVisible();

    await page.getByTitle("Excluir arquivo").first().click();
    await page.getByRole("dialog").getByRole("button", { name: /Excluir/i }).click();
    await expect(page.getByText("memorial-teste.pdf")).not.toBeVisible();
  });
});
