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

interface MagicLinkEmailProps {
  url: string;
  organizationName?: string;
}

export function MagicLinkEmail({ url, organizationName }: MagicLinkEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Entrar em {organizationName ?? "Atrium"}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Entrar em {organizationName ?? "Atrium"}
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            Clique no link abaixo para entrar. Este link expira em 1 hora e só pode ser usado uma vez.
          </Text>
          <Link
            href={url}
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
            Entrar
          </Link>
          <Text
            style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}
          >
            Se você não solicitou este e-mail, pode ignorá-lo com segurança.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
