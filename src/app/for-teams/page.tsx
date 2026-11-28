import type { Metadata } from "next";
import ForTeams from "@/views/ForTeams";

export const metadata: Metadata = {
  title: "ORIVE for Teams – Corporate Wellbeing, Team-Workshops & Retreats",
  description:
    "Kuratierte Breathwork-, Eisbaden-, Yoga- und Sound-Sessions, Team-Offsites und Mitarbeiter-Guthaben über Europas größtes Facilitator-Netzwerk.",
};

export default function ForTeamsPage() {
  return <ForTeams />;
}
