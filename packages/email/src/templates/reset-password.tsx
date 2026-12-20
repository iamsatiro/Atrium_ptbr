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

interface ResetPasswordEmailProps {
  url: string;
}

export function ResetPasswordEmail({ url }: ResetPasswordEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Redefina sua senha do Atrium</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Redefina sua senha
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            Recebemos uma solicitação para redefinir sua senha. Clique no link abaixo
            para escolher uma nova senha. Este link expira em 1 hora.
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
            Redefinir senha
          </Link>
          <Text
            style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}
          >
            Se você não solicitou a redefinição de senha, pode ignorar este
            e-mail com segurança. Sua senha não será alterada.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
