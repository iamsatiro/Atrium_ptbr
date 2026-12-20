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

interface DocumentReminderEmailProps {
  clientName: string;
  projectName: string;
  documentTitle: string;
  documentType: string;
  portalUrl: string;
  expiresAt?: string;
  variant?: "document" | "approval";
}

export function DocumentReminderEmail({
  clientName,
  projectName,
  documentTitle,
  documentType,
  portalUrl,
  expiresAt,
  variant = "document",
}: DocumentReminderEmailProps) {
  const isApproval: boolean = variant === "approval";
  return (
    <Html>
      <Head />
      <Preview>Lembrete: {documentType} aguardando sua resposta — {documentTitle}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            {isApproval ? "Aguardando sua aprovação" : "Lembrete de documento"}
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            {clientName}, o documento ({documentType}){" "}
            <strong>{documentTitle}</strong> em {projectName} ainda
            aguarda sua resposta.
          </Text>
          {expiresAt && (
            <Text style={{ fontSize: "14px", color: "#b91c1c" }}>
              Este documento expira em {expiresAt}. Por favor, responda antes dessa data.
            </Text>
          )}
          <Text style={{ fontSize: "14px", color: "#374151" }}>
            Por favor, revise o documento e envie sua resposta.
          </Text>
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
