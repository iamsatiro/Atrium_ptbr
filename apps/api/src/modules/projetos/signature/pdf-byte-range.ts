import * as asn1js from "asn1js";
import type { ValidationErrorCode } from "@atrium/shared";
import { toArrayBuffer } from "./trust-store";

export interface ExtractedPdfSignature {
  index: number;
  isDocTimeStamp: boolean;
  subFilter: string | null;
  byteRange: [number, number, number, number];
  byteRangeIntact: boolean;
  signedData: Buffer;
  cmsDer: Buffer;
}

export type PdfExtractionResult =
  | { ok: true; signatures: ExtractedPdfSignature[]; docTimeStamps: ExtractedPdfSignature[] }
  | { ok: false; errorCode: ValidationErrorCode; message: string };

function trimAsn1Padding(rawCms: Buffer): Buffer {
  if (rawCms.length === 0) return rawCms;
  const parsed = asn1js.fromBER(toArrayBuffer(rawCms));
  if (parsed.offset > 0 && parsed.offset <= rawCms.length) {
    return rawCms.subarray(0, parsed.offset);
  }
  return rawCms;
}

function findMatchingContents(
  binary: string,
  byteRangePos: number,
  byteRangeEnd: number,
): { hex: string; start: number; end: number; dictSlice: string } | null {
  // Busca a janela do dicionário de assinatura ao redor de /ByteRange
  const windowStart = Math.max(0, binary.lastIndexOf("<<", byteRangePos));
  const windowEndCandidate = binary.indexOf(">>", byteRangeEnd);
  const windowEnd =
    windowEndCandidate === -1
      ? Math.min(binary.length, byteRangeEnd + 65_536)
      : Math.min(binary.length, windowEndCandidate + 2);

  // Primeiro tenta dentro do mesmo dicionário << ... >>
  const dictSlice = binary.slice(windowStart, windowEnd);
  const contentsRegex = /\/Contents\s*<([0-9a-fA-F\s]+)>/;
  const localMatch = contentsRegex.exec(dictSlice);
  if (localMatch) {
    const start = windowStart + localMatch.index;
    return {
      hex: localMatch[1].replace(/\s+/g, ""),
      start,
      end: start + localMatch[0].length,
      dictSlice,
    };
  }

  // Fallback: busca próximo a ByteRange (até 64 KB após)
  const fallbackEnd = Math.min(binary.length, byteRangeEnd + 65_536);
  const fallbackSlice = binary.slice(Math.max(0, byteRangePos - 65_536), fallbackEnd);
  const fallbackMatch = contentsRegex.exec(fallbackSlice);
  if (!fallbackMatch) return null;
  const baseOffset = Math.max(0, byteRangePos - 65_536);
  return {
    hex: fallbackMatch[1].replace(/\s+/g, ""),
    start: baseOffset + fallbackMatch.index,
    end: baseOffset + fallbackMatch.index + fallbackMatch[0].length,
    dictSlice: fallbackSlice,
  };
}

function hasPdfEncryptDict(binary: string): boolean {
  // Remove conteúdo aproximado de streams para evitar falsos positivos
  const stripped = binary.replace(/stream[\r\n][\s\S]*?endstream/g, "");
  return /\/Encrypt\s+(\d+\s+\d+\s+R|<<)/.test(stripped);
}

export function extractPdfSignatures(buffer: Buffer): PdfExtractionResult {
  if (buffer.length < 8) {
    return {
      ok: false,
      errorCode: "CORRUPTED_PDF",
      message: "Arquivo PDF vazio ou truncado.",
    };
  }

  const headerSlice = buffer.subarray(0, Math.min(buffer.length, 1024)).toString("latin1");
  if (!headerSlice.includes("%PDF-")) {
    return {
      ok: false,
      errorCode: "CORRUPTED_PDF",
      message: "Cabeçalho PDF (%PDF-) ausente ou arquivo corrompido.",
    };
  }

  const binary = buffer.toString("latin1");

  if (hasPdfEncryptDict(binary)) {
    return {
      ok: false,
      errorCode: "ENCRYPTED_PDF",
      message: "PDF protegido por senha/criptografia não pode ser validado automaticamente.",
    };
  }

  const byteRangeRegex = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
  const allEntries: ExtractedPdfSignature[] = [];
  let match: RegExpExecArray | null;

  while ((match = byteRangeRegex.exec(binary)) !== null) {
    const a = parseInt(match[1], 10);
    const b = parseInt(match[2], 10);
    const c = parseInt(match[3], 10);
    const d = parseInt(match[4], 10);

    const boundsValid =
      a >= 0 &&
      b > 0 &&
      c >= a + b &&
      d > 0 &&
      c + d <= buffer.length;

    const contents = findMatchingContents(
      binary,
      match.index,
      match.index + match[0].length,
    );
    if (!contents) continue;

    const subFilterMatch = /\/SubFilter\s*\/([^\s/<>\[\]()]+)/.exec(contents.dictSlice);
    const typeMatch = /\/Type\s*\/(DocTimeStamp|Sig)\b/.exec(contents.dictSlice);
    const subFilter = subFilterMatch?.[1] ?? null;
    const isDocTimeStamp =
      typeMatch?.[1] === "DocTimeStamp" || subFilter === "ETSI.RFC3161";

    const signedData = boundsValid
      ? Buffer.concat([buffer.subarray(a, a + b), buffer.subarray(c, c + d)])
      : Buffer.alloc(0);

    const hexEven = contents.hex.length % 2 === 0 ? contents.hex : `${contents.hex}0`;
    const rawCms = Buffer.from(hexEven, "hex");
    const cmsDer = trimAsn1Padding(rawCms);

    allEntries.push({
      index: allEntries.length,
      isDocTimeStamp,
      subFilter,
      byteRange: [a, b, c, d],
      byteRangeIntact: boundsValid,
      signedData,
      cmsDer,
    });
  }

  if (allEntries.length === 0) {
    return {
      ok: false,
      errorCode: "NO_SIGNATURES",
      message: "Nenhuma assinatura digital (/ByteRange e /Contents) encontrada no PDF.",
    };
  }

  // Checa se a última revisão coberta por ByteRange alcança o EOF (descontando whitespace/%%EOF final)
  const ordered = [...allEntries].sort((x, y) => x.byteRange[2] + x.byteRange[3] - (y.byteRange[2] + y.byteRange[3]));
  const maxCoveredEnd = ordered[ordered.length - 1].byteRange[2] + ordered[ordered.length - 1].byteRange[3];
  const trailing = buffer.subarray(Math.min(maxCoveredEnd, buffer.length)).toString("latin1");
  const trailingClean = trailing.replace(/[\r\n\s]/g, "");
  const eofOk = maxCoveredEnd === buffer.length || trailingClean === "" || trailingClean === "%%EOF";

  if (!eofOk) {
    // Marca a última assinatura como potencialmente alterada após assinatura
    for (const entry of allEntries) {
      if (entry.byteRange[2] + entry.byteRange[3] === maxCoveredEnd) {
        entry.byteRangeIntact = false;
      }
    }
  }

  const signatures = allEntries
    .filter((entry) => !entry.isDocTimeStamp)
    .map((entry, idx) => ({ ...entry, index: idx }));
  const docTimeStamps = allEntries.filter((entry) => entry.isDocTimeStamp);

  if (signatures.length === 0) {
    return {
      ok: false,
      errorCode: "NO_SIGNATURES",
      message: "O PDF contém apenas carimbos de tempo, sem assinaturas de signatários.",
    };
  }

  return { ok: true, signatures, docTimeStamps };
}
