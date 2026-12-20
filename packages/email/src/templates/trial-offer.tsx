import { Link, Text } from "@react-email/components";
import * as React from "react";

export interface TrialActivity {
  sharedProjects: number;
  clients: number;
  updates: number;
}

export interface TrialOfferProps {
  /** From activitySentence(); null hides the line. */
  activityLine: string | null;
  proUrl: string;
  /** Null once Lifetime has sold out. */
  lifetimeUrl: string | null;
  /** e.g. "Limited to 100 seats". */
  lifetimeLabel: string | null;
}

function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}

/** "Até agora, Acme tem 2 projetos compartilhados com clientes, …", or null when there's nothing to say yet. */
export function activitySentence(organizationName: string, activity: TrialActivity): string | null {
  const parts: string[] = [];
  if (activity.sharedProjects > 0) parts.push(`${plural(activity.sharedProjects, "projeto compartilhado", "projetos compartilhados")} com clientes`);
  if (activity.clients > 0) parts.push(`${plural(activity.clients, "cliente", "clientes")} no portal`);
  if (activity.updates > 0) parts.push(`${plural(activity.updates, "atualização publicada", "atualizações publicadas")}`);
  if (parts.length === 0) return null;
  const list: string = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
  return `Até agora, ${organizationName} tem ${list}.`;
}

const BUTTON = {
  display: "inline-block",
  padding: "12px 24px",
  borderRadius: "6px",
  textDecoration: "none",
  fontSize: "16px",
  marginTop: "16px",
  marginRight: "8px",
};

export function OfferButtons({ proUrl, proLabel, lifetimeUrl, lifetimeLabel }: {
  proUrl: string;
  proLabel: string;
  lifetimeUrl: string | null;
  lifetimeLabel: string | null;
}): React.ReactElement {
  return (
    <>
      <Link href={proUrl} style={{ ...BUTTON, backgroundColor: "#006b68", color: "#ffffff" }}>
        {proLabel}
      </Link>
      {lifetimeUrl && (
        <Link href={lifetimeUrl} style={{ ...BUTTON, border: "1px solid #006b68", color: "#006b68" }}>
          Adquirir Vitalício
        </Link>
      )}
      {lifetimeUrl && lifetimeLabel && (
        <Text style={{ fontSize: "13px", color: "#6b7280", marginTop: "8px" }}>
          {`O plano Vitalício é um pagamento único. ${lifetimeLabel}.`}
        </Text>
      )}
    </>
  );
}
