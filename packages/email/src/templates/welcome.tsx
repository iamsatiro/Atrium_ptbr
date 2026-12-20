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

interface WelcomeEmailProps {
  name: string;
  organizationName: string;
  portalUrl: string;
}

export function WelcomeEmail({
  name,
  organizationName,
  portalUrl,
}: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Boas-vindas ao portal de {organizationName}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Boas-vindas, {name}!
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            Você recebeu um convite para o portal do cliente de {organizationName}.
            Aqui você pode acompanhar o andamento dos projetos e acessar arquivos compartilhados.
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
            Acessar portal
          </Link>
        </Container>
      </Body>
    </Html>
  );
}
