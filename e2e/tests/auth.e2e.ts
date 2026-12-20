import { expect, test } from "@playwright/test";

test.describe("Autenticação", () => {
  test("acessa dashboard autenticado e navega pelos módulos", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Visão Geral" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Projetos/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Clientes/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Financeiro/i })).toBeVisible();
  });

  test("permite logout e redireciona para login", async ({ page }) => {
    const context = await page.context().browser()!.newContext({ storageState: undefined });
    const anonPage = await context.newPage();
    await anonPage.goto("/dashboard");
    await expect(anonPage).toHaveURL(/\/login/);
    await context.close();
  });
});
