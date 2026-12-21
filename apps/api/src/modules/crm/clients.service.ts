import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import ExcelJS from "exceljs";
import { PrismaService } from "../../core";
import type { ClientContactInputDto, CreateClientDto } from "./dto/create-client.dto";
import type { UpdateClientDto } from "./dto/update-client.dto";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CLIENT_INCLUDE = {
  contacts: { orderBy: { createdAt: "asc" as const } },
  _count: { select: { projects: true, contracts: true } },
};

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join("").trim();
    }
    if ("result" in value && value.result !== undefined) {
      return cellToString(value.result as ExcelJS.CellValue);
    }
  }
  return "";
}

function mapContactsForCreate(organizationId: string, contacts?: ClientContactInputDto[]) {
  if (!contacts?.length) return [];
  return contacts
    .filter((c) => c.name?.trim())
    .map((c) => ({
      organizationId,
      role: c.role ?? ("OUTRO" as const),
      name: c.name.trim(),
      email: c.email?.trim() || null,
      phone: c.phone?.trim() || null,
    }));
}

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  async findAll(organizationId: string, search?: string) {
    const term = search?.trim();
    return this.prisma.client.findMany({
      where: {
        organizationId,
        ...(term
          ? {
              OR: [
                { nome: { contains: term, mode: "insensitive" } },
                { cnpj: { contains: term, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: CLIENT_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(organizationId: string, id: string) {
    const client = await this.prisma.client.findFirst({
      where: { id, organizationId },
      include: CLIENT_INCLUDE,
    });
    if (!client) {
      throw new NotFoundException("Cliente não encontrado");
    }
    return client;
  }

  async create(organizationId: string, dto: CreateClientDto) {
    const contactsData = mapContactsForCreate(organizationId, dto.contacts);
    return this.prisma.client.create({
      data: {
        organizationId,
        tipo: dto.tipo ?? "PJ",
        nome: dto.nome.trim(),
        cnpj: dto.cnpj?.trim() || null,
        cep: dto.cep?.trim() || null,
        logradouro: dto.logradouro?.trim() || null,
        numero: dto.numero?.trim() || null,
        complemento: dto.complemento?.trim() || null,
        bairro: dto.bairro?.trim() || null,
        responsavelNome: dto.responsavelNome?.trim() || null,
        responsavelEmail: dto.responsavelEmail?.trim() || null,
        responsavelTelefone: dto.responsavelTelefone?.trim() || null,
        responsavelCargo: dto.responsavelCargo?.trim() || null,
        ...(contactsData.length > 0 ? { contacts: { create: contactsData } } : {}),
      },
      include: CLIENT_INCLUDE,
    });
  }

  async update(organizationId: string, id: string, dto: UpdateClientDto) {
    await this.findOne(organizationId, id);
    const contactsData =
      dto.contacts !== undefined
        ? mapContactsForCreate(organizationId, dto.contacts)
        : undefined;
    return this.prisma.client.update({
      where: { id },
      data: {
        ...(dto.tipo !== undefined ? { tipo: dto.tipo } : {}),
        ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
        ...(dto.cnpj !== undefined ? { cnpj: dto.cnpj?.trim() || null } : {}),
        ...(dto.cep !== undefined ? { cep: dto.cep?.trim() || null } : {}),
        ...(dto.logradouro !== undefined ? { logradouro: dto.logradouro?.trim() || null } : {}),
        ...(dto.numero !== undefined ? { numero: dto.numero?.trim() || null } : {}),
        ...(dto.complemento !== undefined ? { complemento: dto.complemento?.trim() || null } : {}),
        ...(dto.bairro !== undefined ? { bairro: dto.bairro?.trim() || null } : {}),
        ...(dto.responsavelNome !== undefined
          ? { responsavelNome: dto.responsavelNome?.trim() || null }
          : {}),
        ...(dto.responsavelEmail !== undefined
          ? { responsavelEmail: dto.responsavelEmail?.trim() || null }
          : {}),
        ...(dto.responsavelTelefone !== undefined
          ? { responsavelTelefone: dto.responsavelTelefone?.trim() || null }
          : {}),
        ...(dto.responsavelCargo !== undefined
          ? { responsavelCargo: dto.responsavelCargo?.trim() || null }
          : {}),
        ...(contactsData !== undefined
          ? {
              contacts: {
                deleteMany: { organizationId },
                ...(contactsData.length > 0 ? { create: contactsData } : {}),
              },
            }
          : {}),
      },
      include: CLIENT_INCLUDE,
    });
  }

  async remove(organizationId: string, id: string) {
    const client = await this.findOne(organizationId, id);
    if (client._count.projects > 0) {
      throw new ConflictException(
        "Não é possível excluir um cliente que possui projetos vinculados.",
      );
    }
    await this.prisma.client.delete({ where: { id } });
    return { deleted: true, id };
  }

  async generateImportTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Clientes");

    sheet.columns = [
      { header: "tipo", key: "tipo", width: 10 },
      { header: "nome", key: "nome", width: 34 },
      { header: "cnpj", key: "cnpj", width: 20 },
      { header: "cep", key: "cep", width: 14 },
      { header: "logradouro", key: "logradouro", width: 28 },
      { header: "numero", key: "numero", width: 12 },
      { header: "complemento", key: "complemento", width: 18 },
      { header: "bairro", key: "bairro", width: 18 },
      { header: "responsavelNome", key: "responsavelNome", width: 26 },
      { header: "responsavelEmail", key: "responsavelEmail", width: 28 },
      { header: "responsavelTelefone", key: "responsavelTelefone", width: 18 },
      { header: "responsavelCargo", key: "responsavelCargo", width: 18 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };

    sheet.addRow({
      tipo: "PJ",
      nome: "Condomínio Residencial Exemplo",
      cnpj: "12.345.678/0001-90",
      cep: "49000-000",
      logradouro: "Av. Beira Mar",
      numero: "1000",
      complemento: "Torre A",
      bairro: "Atalaia",
      responsavelNome: "Maria Silva",
      responsavelEmail: "maria@condominio.com.br",
      responsavelTelefone: "(79) 99999-0000",
      responsavelCargo: "Síndico",
    });

    const out = await workbook.xlsx.writeBuffer();
    return Buffer.from(out);
  }

  async importFromXlsx(
    organizationId: string,
    buffer: Buffer,
  ): Promise<{ created: number; skipped: number; errors: Array<{ row: number; message: string }> }> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
    } catch {
      throw new BadRequestException("Arquivo .xlsx inválido ou corrompido.");
    }

    const sheet = workbook.worksheets[0];
    if (!sheet || sheet.rowCount < 2) {
      return { created: 0, skipped: 0, errors: [] };
    }

    const headerMap = new Map<number, string>();
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      const normalized = normalizeHeader(cellToString(cell.value));
      if (normalized) headerMap.set(colNumber, normalized);
    });

    const existing = await this.prisma.client.findMany({
      where: { organizationId },
      select: { nome: true, cnpj: true },
    });
    const seenNames = new Set(existing.map((c) => c.nome.trim().toLowerCase()));
    const seenCnpjs = new Set(
      existing
        .map((c) => (c.cnpj ?? "").replace(/\D/g, ""))
        .filter((d) => d.length >= 11),
    );

    let created = 0;
    let skipped = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let rowIdx = 2; rowIdx <= sheet.rowCount; rowIdx += 1) {
      const row = sheet.getRow(rowIdx);
      const record: Record<string, string> = {};
      let hasAnyValue = false;

      headerMap.forEach((key, colNumber) => {
        const val = cellToString(row.getCell(colNumber).value);
        if (val) hasAnyValue = true;
        record[key] = val;
      });

      if (!hasAnyValue) continue;

      const nome = record.nome || record.razaosocial || "";
      if (!nome) {
        errors.push({ row: rowIdx, message: "Campo 'nome' é obrigatório." });
        continue;
      }

      const tipo = (record.tipo || "PJ").toUpperCase();
      if (tipo !== "PJ" && tipo !== "PF") {
        errors.push({ row: rowIdx, message: "Campo 'tipo' deve ser PJ ou PF." });
        continue;
      }

      const responsavelEmail = record.responsavelemail || "";
      if (responsavelEmail && !EMAIL_RE.test(responsavelEmail)) {
        errors.push({ row: rowIdx, message: "Campo 'responsavelEmail' inválido." });
        continue;
      }

      const cnpj = record.cnpj || record.cpf || "";
      const cnpjDigits = cnpj.replace(/\D/g, "");
      const nameKey = nome.toLowerCase();

      if ((cnpjDigits.length >= 11 && seenCnpjs.has(cnpjDigits)) || seenNames.has(nameKey)) {
        skipped += 1;
        continue;
      }

      await this.prisma.client.create({
        data: {
          organizationId,
          tipo,
          nome,
          cnpj: cnpj || null,
          cep: record.cep || null,
          logradouro: record.logradouro || null,
          numero: record.numero || null,
          complemento: record.complemento || null,
          bairro: record.bairro || null,
          responsavelNome: record.responsavelnome || null,
          responsavelEmail: responsavelEmail || null,
          responsavelTelefone: record.responsaveltelefone || null,
          responsavelCargo: record.responsavelcargo || null,
        },
      });

      seenNames.add(nameKey);
      if (cnpjDigits.length >= 11) seenCnpjs.add(cnpjDigits);
      created += 1;
    }

    return { created, skipped, errors };
  }
}
