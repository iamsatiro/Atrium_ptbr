import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from "@react-email/components";
import * as React from "react";
import { OfferButtons, type TrialOfferProps } from "./trial-offer";

interface TrialEndedEmailProps extends TrialOfferProps {
  organizationName: string;
}

const SWITCHED_OFF = [
  "Seu domínio personalizado não exibe mais o portal",
  "Não é possível enviar documentos para assinatura",
  "Clientes não podem pagar faturas online",
  "O portal exibe \"Desenvolvido com Atrium\"",
];

export function TrialEndedEmail({
  organizationName,
  activityLine,
  proUrl,
  lifetimeUrl,
  lifetimeLabel,
}: TrialEndedEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Seu período de teste do Atrium Pro terminou</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Seu período de teste Pro terminou
          </Heading>
          {activityLine && <Text style={{ fontSize: "16px", lineHeight: "24px" }}>{activityLine}</Text>}
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            <strong>{organizationName}</strong> agora está no plano Gratuito. Veja o que mudou:
          </Text>
          {SWITCHED_OFF.map((item) => (
            <Text key={item} style={{ fontSize: "15px", lineHeight: "20px", margin: "4px 0 4px 12px" }}>
              • {item}
            </Text>
          ))}
          <Text style={{ fontSize: "14px", color: "#374151", marginTop: "16px" }}>
            Nada foi excluído. Faça o upgrade e tudo — incluindo seu domínio personalizado — volta imediatamente.
          </Text>
          <OfferButtons proUrl={proUrl} proLabel="Fazer upgrade para o Pro" lifetimeUrl={lifetimeUrl} lifetimeLabel={lifetimeLabel} />
          <Text style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}>
            Você está recebendo este e-mail porque é proprietário de um workspace no Atrium.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
