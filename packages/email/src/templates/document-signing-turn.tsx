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

interface DocumentSigningTurnEmailProps {
  clientName: string;
  projectName: string;
  documentTitle: string;
  documentType: string;
  portalUrl: string;
}

export function DocumentSigningTurnEmail({
  clientName,
  projectName,
  documentTitle,
  documentType,
  portalUrl,
}: DocumentSigningTurnEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Sua vez de assinar: {documentTitle}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            É a sua vez de assinar
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            {clientName}, o documento ({documentType}){" "}
            <strong>{documentTitle}</strong> em {projectName} está pronto para
            a sua assinatura. Os signatários anteriores já preencheram os campos deles.
          </Text>
          <Text style={{ fontSize: "14px", color: "#374151" }}>
            Por favor, revise e assine o documento assim que possível.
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
            Assinar documento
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
