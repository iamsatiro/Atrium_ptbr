import { inflateRawSync, inflateSync } from "zlib";
import type { FileReviewFlag } from "@atrium/shared";

const FIVE_MB_BYTES = 5 * 1024 * 1024;
const GENERIC_ADDRESS_WORDS = new Set([
  "rua",
  "avenida",
  "av",
  "travessa",
  "alameda",
  "praca",
  "rodovia",
  "estrada",
  "lote",
  "bloco",
  "quadra",
  "conjunto",
]);

export interface DocumentProjectContext {
  sameAddressAsClient?: boolean;
  edificacaoCep?: string | null;
  edificacaoLogradouro?: string | null;
  edificacaoNumero?: string | null;
  edificacaoBairro?: string | null;
  client?: {
    cnpj?: string | null;
    cep?: string | null;
    logradouro?: string | null;
    numero?: string | null;
    bairro?: string | null;
  } | null;
}

export interface DocumentValidationInput {
  fileName: string;
  mimetype?: string | null;
  sizeBytes: number;
  buffer?: Buffer | null;
  tipoDocumento?: string | null;
  projectContext?: DocumentProjectContext | null;
}

export interface DocumentValidationOutput {
  reviewFlags: FileReviewFlag[];
  extractedValorDae: number | null;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function decodePdfLiteralString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch !== "\\") {
      out += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    i += 1;
    if (next === "n") out += "\n";
    else if (next === "r") out += "\r";
    else if (next === "t") out += "\t";
    else if (next === "b") out += "\b";
    else if (next === "f") out += "\f";
    else if (next === "(" || next === ")" || next === "\\") out += next;
    else if (next >= "0" && next <= "7") {
      const octMatch = raw.slice(i, i + 3).match(/^[0-7]{1,3}/);
      if (octMatch) {
        out += String.fromCharCode(parseInt(octMatch[0], 8));
        i += octMatch[0].length - 1;
      }
    } else {
      out += next;
    }
  }
  return out;
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/\s+/g, "");
  if (clean.length < 2) return "";
  const even = clean.length % 2 === 0 ? clean : `${clean}0`;
  const bytes = Buffer.from(even, "hex");
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let out = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  return bytes.toString("latin1");
}

function extractStringsFromContentStream(streamText: string): string[] {
  const parts: string[] = [];
  let inArray = false;
  let arrayBuf = "";

  const pushToken = (decoded: string) => {
    if (!decoded) return;
    if (inArray) {
      arrayBuf += decoded;
    } else if (decoded.trim()) {
      parts.push(decoded);
    }
  };

  let i = 0;
  while (i < streamText.length) {
    if (streamText[i] === "[") {
      inArray = true;
      arrayBuf = "";
      i += 1;
      continue;
    }
    if (streamText[i] === "]" && inArray) {
      inArray = false;
      if (arrayBuf.trim()) parts.push(arrayBuf);
      arrayBuf = "";
      i += 1;
      continue;
    }
    if (inArray && (streamText[i] === "-" || (streamText[i] >= "0" && streamText[i] <= "9"))) {
      const numMatch = streamText.slice(i).match(/^-?\d+(?:\.\d+)?/);
      if (numMatch) {
        const val = Number(numMatch[0]);
        if (val < -120 && arrayBuf && !arrayBuf.endsWith(" ")) {
          arrayBuf += " ";
        }
        i += numMatch[0].length;
        continue;
      }
    }

    if (streamText[i] === "(") {
      let depth = 1;
      const start = i + 1;
      let j = start;
      while (j < streamText.length && depth > 0) {
        if (streamText[j] === "\\" && j + 1 < streamText.length) {
          j += 2;
          continue;
        }
        if (streamText[j] === "(") depth += 1;
        else if (streamText[j] === ")") depth -= 1;
        j += 1;
      }
      if (depth === 0) {
        pushToken(decodePdfLiteralString(streamText.slice(start, j - 1)));
      }
      i = j;
      continue;
    }

    if (streamText[i] === "<" && streamText[i + 1] !== "<") {
      const end = streamText.indexOf(">", i + 1);
      if (end > i + 1) {
        const hex = streamText.slice(i + 1, end);
        if (/^[0-9a-fA-F\s]+$/.test(hex)) {
          pushToken(decodePdfHexString(hex));
        }
        i = end + 1;
        continue;
      }
    }

    i += 1;
  }

  return parts;
}

export function extractTextFromPdfBuffer(buffer: Buffer): string {
  if (!buffer || buffer.length === 0) return "";

  const rawLatin1 = buffer.toString("latin1");
  const collected: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(rawLatin1)) !== null) {
    const streamBody = Buffer.from(match[1], "latin1");
    let decodedStream = "";

    try {
      decodedStream = inflateSync(streamBody).toString("latin1");
    } catch {
      try {
        decodedStream = inflateRawSync(streamBody).toString("latin1");
      } catch {
        decodedStream = match[1];
      }
    }

    const tokens = extractStringsFromContentStream(decodedStream);
    if (tokens.length > 0) {
      collected.push(tokens.join(" "));
    }
  }

  if (collected.length > 0) {
    return collected.join("\n").trim();
  }

  // Fallback for lightweight uncompressed PDFs
  const literalTokens = extractStringsFromContentStream(rawLatin1);
  if (literalTokens.length > 0) {
    return literalTokens.join(" ").trim();
  }

  return rawLatin1.replace(/[^\x20-\x7E\xA0-\xFF\n]+/g, " ").trim();
}

export function extractDaeValueFromText(text: string): number | null {
  if (!text) return null;

  const parseBrl = (raw: string): number | null => {
    const normalized = raw.replace(/\./g, "").replace(",", ".");
    const val = Number(normalized);
    return Number.isFinite(val) && val > 0 ? val : null;
  };

  // Prioritize values near DAE keywords
  const keywordRegex =
    /(?:valor\s+total|total\s+a\s+pagar|valor\s+do\s+documento|valor\s+dae|valor)[^\d]{0,30}(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/gi;
  const keywordMatches: number[] = [];
  let km: RegExpExecArray | null;
  while ((km = keywordRegex.exec(text)) !== null) {
    const parsed = parseBrl(km[1]);
    if (parsed !== null) keywordMatches.push(parsed);
  }
  if (keywordMatches.length > 0) {
    return keywordMatches[0];
  }

  // Fallback: any R$ value
  const currencyRegex = /R\$\s*(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/gi;
  const allMatches: number[] = [];
  let cm: RegExpExecArray | null;
  while ((cm = currencyRegex.exec(text)) !== null) {
    const parsed = parseBrl(cm[1]);
    if (parsed !== null) allMatches.push(parsed);
  }
  if (allMatches.length > 0) {
    return Math.max(...allMatches);
  }

  return null;
}

export function evaluateDocumentReviewRules(
  input: DocumentValidationInput,
): DocumentValidationOutput {
  const reviewFlags: FileReviewFlag[] = [];
  let extractedValorDae: number | null = null;

  if (input.sizeBytes > FIVE_MB_BYTES) {
    reviewFlags.push({
      code: "FILE_OVER_5MB",
      severity: "warning",
      message: "Arquivo excede 5 MB (atenção para protocolo no CBMSE).",
    });
  }

  const isPdfName = input.fileName.toLowerCase().endsWith(".pdf");
  const isPdfMime =
    !input.mimetype ||
    input.mimetype === "application/pdf" ||
    input.mimetype === "application/octet-stream";

  if (!isPdfName || !isPdfMime) {
    reviewFlags.push({
      code: "NON_PDF_FILE",
      severity: "warning",
      message: "Arquivo não está em formato PDF.",
    });
    return { reviewFlags, extractedValorDae };
  }

  if (!input.buffer || input.buffer.length === 0) {
    return { reviewFlags, extractedValorDae };
  }

  const text = extractTextFromPdfBuffer(input.buffer);
  const ctx = input.projectContext;

  if (input.tipoDocumento?.trim().toUpperCase() === "DAE") {
    extractedValorDae = extractDaeValueFromText(text);
  }

  if (!ctx) {
    return { reviewFlags, extractedValorDae };
  }

  const expectedCnpj = (ctx.client?.cnpj ?? "").replace(/\D/g, "");
  const expectedCep = (
    ctx.sameAddressAsClient === false ? ctx.edificacaoCep : ctx.client?.cep
  )?.replace(/\D/g, "") ?? "";
  const expectedLogradouro = (
    ctx.sameAddressAsClient === false
      ? ctx.edificacaoLogradouro
      : ctx.client?.logradouro
  )?.trim() ?? "";

  if (!expectedCnpj && !expectedCep && !expectedLogradouro) {
    reviewFlags.push({
      code: "PROJECT_DATA_MISSING",
      severity: "info",
      message:
        "Cadastro do projeto/cliente sem CNPJ, CEP ou endereço para validação cruzada.",
    });
    return { reviewFlags, extractedValorDae };
  }

  if (!text) {
    return { reviewFlags, extractedValorDae };
  }

  // 1. CNPJ cross-check
  if (expectedCnpj.length === 14) {
    const foundCnpjs = [...text.matchAll(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g)].map(
      (m) => m[0].replace(/\D/g, ""),
    );
    if (foundCnpjs.length > 0 && !foundCnpjs.includes(expectedCnpj)) {
      reviewFlags.push({
        code: "CNPJ_MISMATCH",
        severity: "warning",
        message: "CNPJ encontrado no PDF diverge do CNPJ cadastrado no cliente.",
        expected: expectedCnpj,
        found: foundCnpjs[0],
      });
    }
  }

  // 2. CEP cross-check
  if (expectedCep.length === 8) {
    const foundCeps = [...text.matchAll(/\b\d{5}-?\d{3}\b/g)].map((m) =>
      m[0].replace(/\D/g, ""),
    );
    if (foundCeps.length > 0 && !foundCeps.includes(expectedCep)) {
      reviewFlags.push({
        code: "CEP_MISMATCH",
        severity: "warning",
        message: "CEP encontrado no PDF diverge do CEP cadastrado na edificação/cliente.",
        expected: expectedCep,
        found: foundCeps[0],
      });
    }
  }

  // 3. Address cross-check
  if (expectedLogradouro) {
    const normalizedPdf = normalizeText(text);
    const tokens = normalizeText(expectedLogradouro)
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 4 && !GENERIC_ADDRESS_WORDS.has(t));

    if (tokens.length > 0 && normalizedPdf.length >= 30) {
      const anyMatch = tokens.some((token) => normalizedPdf.includes(token));
      if (!anyMatch) {
        reviewFlags.push({
          code: "ADDRESS_MISMATCH",
          severity: "warning",
          message:
            "Endereço da edificação/cliente não foi localizado no texto do PDF.",
          expected: expectedLogradouro,
        });
      }
    }
  }

  return { reviewFlags, extractedValorDae };
}
