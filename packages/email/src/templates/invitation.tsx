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

interface InvitationEmailProps {
  inviteUrl: string;
  organizationName: string;
  inviterName?: string;
  /** Shown as "This invitation expires on ...". */
  expiresOn?: string;
  /** The follow-up sent a few days later to an invite nobody has accepted. */
  reminder?: boolean;
}

export function InvitationEmail({
  inviteUrl,
  organizationName,
  inviterName,
  expiresOn,
  reminder = false,
}: InvitationEmailProps) {
  const heading: string = reminder
    ? `Seu convite para ${organizationName} está aguardando`
    : `Você foi convidado para ${organizationName}`;
  return (
    <Html>
      <Head />
      <Preview>{heading}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            {heading}
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            {inviterName
              ? `${inviterName} convidou você para acessar`
              : "Você foi convidado para acessar"}{" "}
            o portal do cliente de {organizationName}. Clique abaixo para aceitar o
            convite e acessar seus projetos.
          </Text>
          <Link
            href={inviteUrl}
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
            Aceitar convite
          </Link>
          {expiresOn && (
            <Text style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}>
              Este convite expira em {expiresOn}.
            </Text>
          )}
          <Text
            style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}
          >
            Se você não esperava este convite, pode ignorar este e-mail com segurança.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
