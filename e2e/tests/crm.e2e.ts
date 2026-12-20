import { expect, test } from "@playwright/test";

test.describe("Módulo CRM - Clientes", () => {
  test("cria, edita e exclui um cliente", async ({ page }) => {
    const nome = `Cliente E2E ${Date.now()}`;
    const nomeEditado = `${nome} Editado`;

    await page.goto("/dashboard/crm");
    await page.getByRole("button", { name: /Novo Cliente/i }).click();

    await page.locator("#client-nome").fill(nome);
    await page.locator("#client-cnpj").fill("12.345.678/0001-90");
    await page.locator("#client-cep").fill("49000-000");
    await page.locator("#client-logradouro").fill("Av. Beira Mar");
    await page.locator("#client-numero").fill("100");
    await page.locator("#client-bairro").fill("Centro");
    await page.getByRole("button", { name: /Criar cliente/i }).click();

    await expect(page.getByText(nome)).toBeVisible();

    const row = page.locator("tr", { hasText: nome });
    await row.getByTitle("Editar cliente").click();
    await page.locator("#client-nome").fill(nomeEditado);
    await page.getByRole("button", { name: /Salvar alterações/i }).click();

    await expect(page.getByText(nomeEditado)).toBeVisible();

    const editedRow = page.locator("tr", { hasText: nomeEditado });
    await editedRow.getByTitle("Excluir cliente").click();
    await page.getByRole("dialog").getByRole("button", { name: /Excluir/i }).click();

    await expect(page.getByText(nomeEditado)).not.toBeVisible();
  });
});
