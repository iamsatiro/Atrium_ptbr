import { PrismaClient } from "@prisma/client";
import { ensureDefaultProjectServices } from "./default-project-services";

const prisma = new PrismaClient();

async function main() {
  await prisma.$connect();
  const orgs = await prisma.organization.findMany({ select: { id: true } });
  for (const org of orgs) {
    await ensureDefaultProjectServices(prisma, org.id);
  }
  console.log("Database ready. Create your first account at /signup.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
