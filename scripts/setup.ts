import { existsSync, copyFileSync, readFileSync } from "fs";
import { join } from "path";
import { $ } from "bun";

const root = join(import.meta.dirname, "..");
const dbDir = join(root, "packages/database");

function loadEnv(envPath: string) {
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex);
    let value = trimmed.slice(eqIndex + 1);
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

async function run() {
  const envPath = join(root, ".env");
  const envExamplePath = join(root, ".env.example");
  if (!existsSync(envPath)) {
    copyFileSync(envExamplePath, envPath);
    console.log("Created .env from .env.example");
  } else {
    console.log(".env already exists, skipping copy");
  }

  loadEnv(envPath);

  console.log("\nStarting PostgreSQL...");
  await $`docker compose -f docker-compose.dev.yml up -d`.cwd(root);

  console.log("Waiting for PostgreSQL to be ready...");
  for (let i = 0; i < 30; i++) {
    try {
      await $`docker compose -f docker-compose.dev.yml exec -T postgres pg_isready -U atrium`.cwd(root).quiet();
      break;
    } catch {
      await Bun.sleep(1000);
    }
  }

  console.log("\nInstalling dependencies...");
  await $`bun install`.cwd(root);

  console.log("\nGenerating Prisma client...");
  await $`bunx prisma generate`.cwd(dbDir);

  console.log("\nPushing database schema...");
  await $`bun run ./scripts/ensure-extensions.ts`.cwd(dbDir);
  await $`bunx prisma db push`.cwd(dbDir);

  console.log("\nRunning seed...");
  await $`bun run packages/database/src/seed.ts`.cwd(root);

  console.log("\n--- Ready! Run: bun run dev ---");
}

run().catch((err) => {
  console.error("Setup failed:", err.message);
  process.exit(1);
});
