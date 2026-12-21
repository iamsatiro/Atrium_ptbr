import { describe, expect, it, mock } from "bun:test";
import type { PrismaService } from "../../core";
import { CrmNextService } from "./crm-next.service";

function createMockPrisma() {
  return {
    crmLead: {
      findFirst: mock((): Promise<unknown> =>
        Promise.resolve({
          id: "lead_1",
          organizationId: "org_1",
          nome: "João Silva",
          empresa: "Empresa Alpha",
          email: "joao@alpha.com",
          telefone: "79999990000",
        }),
      ),
      update: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "lead_1", ...args.data }),
      ),
    },
    client: {
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "cli_new", ...args.data }),
      ),
    },
    crmOpportunity: {
      create: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "opp_1", ...args.data }),
      ),
    },
    crmActivity: {
      findFirst: mock(() => Promise.resolve({ id: "act_1", organizationId: "org_1" })),
      update: mock((args: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: "act_1", ...args.data }),
      ),
    },
  };
}

describe("CrmNextService", () => {
  it("converts a lead into a Client and optionally creates an Opportunity", async () => {
    const prisma = createMockPrisma();
    const service = new CrmNextService(prisma as unknown as PrismaService);

    const res = (await service.convertLead("org_1", "usr_1", "lead_1", {
      createOpportunity: true,
      opportunityValor: 15000,
    })) as {
      client: { id: string };
      lead: { status: string };
      opportunity: { valor: number } | null;
    };

    expect(res.client.id).toBe("cli_new");
    expect(res.lead.status).toBe("CONVERTIDO");
    expect(res.opportunity?.valor).toBe(15000);
  });

  it("toggles activity completion scoped to organizationId", async () => {
    const prisma = createMockPrisma();
    const service = new CrmNextService(prisma as unknown as PrismaService);

    const updated = await service.updateActivity("org_1", "act_1", {
      concluida: true,
    });
    expect(updated.concluida).toBe(true);
  });
});
