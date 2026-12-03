import type { Metadata } from "next";
import ForTeams from "@/views/ForTeams";

export const metadata: Metadata = {
  title: "ORIVE für Unternehmen – Corporate Wellbeing, Offsites & Mitarbeiter-Guthaben",
  description:
    "Kuratierte Breathwork-, Eisbaden-, Yoga- und Sound-Formate, Leadership-Offsites und flexible Mitarbeiter-Guthaben über Europas größtes Facilitator-Netzwerk – einfach auf Rechnung.",
  alternates: { canonical: "/for-teams" },
};

export default function ForTeamsPage() {
  return <ForTeams />;
}
