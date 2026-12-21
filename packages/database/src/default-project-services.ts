import type { PrismaClient } from "@prisma/client";

export const DEFAULT_PROJECT_SERVICES: readonly string[] = [
  "PSCIP",
  "CLCB",
  "AVCB",
  "Laudo Técnico",
  "ART / RRT",
  "Brigada de Incêndio",
  "Sinalização e Iluminação",
  "Hidrantes",
  "Alarme e Detecção",
  "SPDA",
  "CMAR",
  "Pressurização de Escada",
];

/**
 * Popula os 12 serviços padrão de projeto para uma organização caso ela ainda
 * não possua nenhum registro em `project_service` (idempotente).
 */
export async function ensureDefaultProjectServices(
  prisma: PrismaClient,
  organizationId: string,
): Promise<void> {
  const existing = await prisma.projectService.count({
    where: { organizationId },
  });
  if (existing > 0) return;

  await prisma.projectService.createMany({
    data: DEFAULT_PROJECT_SERVICES.map((name, index) => ({
      organizationId,
      name,
      active: true,
      sortOrder: index,
    })),
    skipDuplicates: true,
  });
}
