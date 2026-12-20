import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from "@react-email/components";
import * as React from "react";

interface DocumentUploadedEmailProps {
  clientName: string;
  projectName: string;
  documentTitle: string;
  documentType: string;
  portalUrl: string;
  variant?: "document" | "approval";
  note?: string | null;
}

export function DocumentUploadedEmail({
  clientName,
  projectName,
  documentTitle,
  documentType,
  portalUrl,
  variant = "document",
  note,
}: DocumentUploadedEmailProps) {
  const isApproval: boolean = variant === "approval";
  return (
    <Html>
      <Head />
      <Preview>
        {isApproval
          ? `${documentTitle} precisa da sua aprovação`
          : `Novo documento em ${projectName}: ${documentTitle}`}
      </Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            {isApproval ? "Pronto para sua revisão" : "Novo documento disponível"}
          </Heading>
          {isApproval ? (
            <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
              {clientName}, <strong>{documentTitle}</strong> em {projectName} está
              pronto para você aprovar ou solicitar alterações.
            </Text>
          ) : (
            <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
              {clientName}, um novo arquivo ({documentType}) foi adicionado a{" "}
              {projectName}: <strong>{documentTitle}</strong>
            </Text>
          )}
          {isApproval && note && (
            <Text
              style={{
                fontSize: "14px",
                color: "#374151",
                borderLeft: "3px solid #e5e7eb",
                paddingLeft: "12px",
              }}
            >
              {note}
            </Text>
          )}
          {!isApproval && (
            <Text style={{ fontSize: "14px", color: "#374151" }}>
              Por favor, revise o documento e envie sua resposta.
            </Text>
          )}
          <Link
            href={portalUrl}
            style={{
              display: "inline-block",
              padding: "12px 24px",
              backgroundColor: "#006b68",
              color: "#ffffff",
              borderRadius: "6px",
              textDecoration: "none",
              fontSize: "16px",
              marginTop: "16px",
            }}
          >
            {isApproval ? "Revisar" : "Ver documento"}
          </Link>
          <Text
            style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}
          >
            Você está recebendo este e-mail porque é cliente neste projeto.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
