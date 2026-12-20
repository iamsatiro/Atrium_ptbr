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

interface ReminderProject {
  name: string;
  lastUpdate: string;
  draftUrl: string;
}

interface WeeklyUpdateReminderEmailProps {
  organizationName: string;
  projects: ReminderProject[];
  settingsUrl: string;
}

export function WeeklyUpdateReminderEmail({
  organizationName,
  projects,
  settingsUrl,
}: WeeklyUpdateReminderEmailProps) {
  const count = projects.length;
  const noun = count === 1 ? "cliente aguarda" : "clientes aguardam";
  return (
    <Html>
      <Head />
      <Preview>
        {String(count)} {noun} a atualização desta semana
      </Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Hora das atualizações semanais para clientes
          </Heading>
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            Estes projetos de {organizationName} não recebem uma atualização há uma semana. O Atrium
            preparou um rascunho para cada um com base no que foi concluído, para você revisar e enviar em um minuto.
          </Text>
          {projects.map((project) => (
            <Text key={project.draftUrl} style={{ fontSize: "15px", lineHeight: "22px", margin: "12px 0" }}>
              <strong>{project.name}</strong>
              <br />
              <span style={{ color: "#6b7280", fontSize: "13px" }}>{project.lastUpdate}</span>
              <br />
              <Link href={project.draftUrl} style={{ color: "#006b68", fontSize: "14px" }}>
                Revisar rascunho da atualização →
              </Link>
            </Text>
          ))}
          <Text style={{ fontSize: "13px", color: "#6b7280", marginTop: "32px" }}>
            Você recebe este lembrete às sextas-feiras quando um projeto com cliente completa uma semana sem atualização.{" "}
            <Link href={settingsUrl} style={{ color: "#6b7280" }}>
              Desativar estes lembretes
            </Link>
            .
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
