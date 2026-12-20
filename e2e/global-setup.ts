import { chromium } from "@playwright/test";

async function globalSetup() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  const email = `e2e-${Date.now()}@test.local`;
  const password = "TestPass123!";
  const apiUrl = "http://localhost:3001";

  const res = await page.request.post(`${apiUrl}/api/onboarding/signup`, {
    data: {
      name: "E2E Test User",
      email,
      password,
      orgName: "E2E Test Org",
    },
  });

  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`Signup failed (${res.status()}): ${body}`);
  }

  await page.goto("http://localhost:3000/dashboard", {
    waitUntil: "networkidle",
    timeout: 15000,
  });

  if (page.url().includes("/login")) {
    await page.goto("http://localhost:3000/login");
    await page.getByLabel(/e-mail/i).fill(email);
    await page.getByLabel(/senha/i).fill(password);
    await page.getByRole("button", { name: /entrar/i }).click();
    await page.waitForURL("**/dashboard", { timeout: 15000 });
  }

  await context.storageState({ path: "e2e/.auth/user.json" });
  await browser.close();
}

export default globalSetup;
