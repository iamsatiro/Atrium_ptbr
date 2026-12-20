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

interface TrialEndingEmailProps extends TrialOfferProps {
  organizationName: string;
  daysLeft: number;
  endsOn: string;
}

const PRO_FEATURES = [
  "Seu domínio personalizado",
  "Assinaturas eletrônicas em contratos e propostas",
  "Pagamentos de faturas online pelo portal",
  "Portal white-label sem a marca Atrium",
];

export function TrialEndingEmail({
  organizationName,
  daysLeft,
  endsOn,
  activityLine,
  proUrl,
  lifetimeUrl,
  lifetimeLabel,
}: TrialEndingEmailProps) {
  const dayWord = daysLeft === 1 ? "dia" : "dias";
  return (
    <Html>
      <Head />
      <Preview>Seu período de teste do Atrium Pro termina em {String(daysLeft)} {dayWord}</Preview>
      <Body style={{ fontFamily: "sans-serif", padding: "40px 0" }}>
        <Container style={{ maxWidth: "480px", margin: "0 auto" }}>
          <Heading style={{ fontSize: "24px", marginBottom: "24px" }}>
            Seu período de teste Pro termina em {daysLeft} {dayWord}
          </Heading>
          {activityLine && <Text style={{ fontSize: "16px", lineHeight: "24px" }}>{activityLine}</Text>}
          <Text style={{ fontSize: "16px", lineHeight: "24px" }}>
            O período de teste Pro de <strong>{organizationName}</strong> termina em {endsOn}.
            Depois disso, seu workspace passará para o plano Gratuito e estes recursos serão desativados:
          </Text>
          {PRO_FEATURES.map((feature) => (
            <Text key={feature} style={{ fontSize: "15px", lineHeight: "20px", margin: "4px 0 4px 12px" }}>
              • {feature}
            </Text>
          ))}
          <Text style={{ fontSize: "14px", color: "#374151", marginTop: "16px" }}>
            Seus projetos, arquivos e clientes permanecem exatamente como estão.
          </Text>
          <OfferButtons proUrl={proUrl} proLabel="Manter Pro" lifetimeUrl={lifetimeUrl} lifetimeLabel={lifetimeLabel} />
          <Text style={{ fontSize: "14px", color: "#6b7280", marginTop: "24px" }}>
            Você está recebendo este e-mail porque é proprietário de um workspace no Atrium em período de teste Pro.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
