"use client";

import Link from 'next/link';
import { Layout } from "@/components/Layout";
import { EuropeFacilitatorMap } from "@/components/EuropeFacilitatorMap";
import { ArrowRight, Search, MapPin, Sparkles, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";

const About = () => {
  const { copy } = useLanguage();
  const points = [
    { icon: Search, t: copy("Ein Verzeichnis für ganz Europa", "One directory for all of Europe"), d: copy("Breathwork, Yoga, Eisbaden, Sound Healing, Coaching, Körperarbeit und mehr – Facilitators und ihre Angebote an einem Ort.", "Breathwork, yoga, ice bathing, sound healing, coaching, bodywork and more – facilitators and their offers in one place.") },
    { icon: Sparkles, t: copy("KI-Suche in deinen Worten", "AI search in your own words"), d: copy("Beschreib, was du suchst – etwa „Eisbaden in Hamburg am Wochenende“ – und die Suche findet passende Profile und Termine.", "Describe what you are looking for – e.g. “ice bathing in Hamburg this weekend” – and the search finds matching profiles and dates.") },
    { icon: MapPin, t: copy("Echte Angebote mit Ort und Preis", "Real offers with place and price"), d: copy("Wir zeigen die Angaben der Anbieter und verlinken auf das Original. Gebucht wird beim Anbieter oder – wo angegeben – direkt über ORIVE.", "We show the providers' own details and link to the original. You book with the provider or – where stated – directly via ORIVE.") },
    { icon: ShieldCheck, t: copy("Transparent für Facilitators", "Transparent for facilitators"), d: copy("Facilitators können ihr Profil übernehmen, korrigieren oder jederzeit entfernen lassen.", "Facilitators can claim, correct or remove their profile at any time.") },
  ];
  return <Layout>
      <div className="relative w-full overflow-hidden border-b border-slate-200/90 bg-gradient-to-b from-[#EBF7F5] via-[#F3FAF8] to-[#F8FAFC] dark:border-white/10 dark:from-[#02182E] dark:via-[#01223F] dark:to-[#011B33] -mt-16 pt-16">
        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-20">
          <h1 className="mb-4 text-4xl font-bold leading-tight tracking-tight text-[#01223F] dark:text-white sm:text-5xl">
            {copy("Über ", "About ")}<span className="bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-transparent">ORIVE</span>
          </h1>
          <p className="mb-2 text-lg text-slate-600 dark:text-white/80">
            Home of Freedom Lovers
          </p>
          <p className="max-w-xl text-xl font-medium text-[#017F80] dark:text-[#00CDAC]">
            {copy(
              "Werde Teil einer wachsenden weltweiten Bewegung in eine neue Welt der Gesundheit",
              "Join a growing worldwide movement into a new world of health"
            )}
          </p>
        </div>
      </div>

      <div className="bg-[#F8FAFC] py-16 dark:bg-[#011B33] sm:py-20">
        <div className="mx-auto max-w-3xl px-6 lg:px-8">
          <div className="space-y-8 text-base leading-relaxed text-slate-600 dark:text-white/70">
            <div className="border-l-2 border-[#00CDAC]/40 py-2 pl-6 space-y-3">
              <h2 className="text-xl font-semibold text-[#01223F] dark:text-white">
                {copy("Ein neues Verständnis von Gesundheit", "A New Understanding of Health")}
              </h2>
              <p>{copy(
                "Wir erleben einen tiefgreifenden Wandel darin, wie die Menschheit Wohlbefinden versteht. Was einst als bloße Abwesenheit von Krankheit galt, wird heute als lebendiger Zustand körperlicher, geistiger, emotionaler und spiritueller Harmonie erkannt. Dieser Wandel ist mehr als ein Trend – er ist ein Erwachen für die tiefe Verbundenheit unserer Existenz.",
                "We are witnessing a profound transformation in how humanity understands wellbeing. What was once seen as the absence of disease is now recognized as a vibrant state of physical, mental, emotional, and spiritual harmony. This shift represents more than a trend—it's an awakening to the interconnected nature of our existence."
              )}</p>
              <p>{copy(
                "In ganz Europa und darüber hinaus entsteht eine bewusste Gesellschaft. Menschen bewegen sich weg von reiner Symptombehandlung hin zu tiefgreifender Heilung an der Wurzel. Sie entdecken, dass wahre Gesundheit aus ganzheitlicher Verbindung erwächst – zu uns selbst, zueinander, zur Natur und zu etwas Größerem als uns selbst.",
                "Across Europe and beyond, a conscious society is emerging. People are moving beyond symptom management toward root-cause healing. They're discovering that true health flows from holistic connection—to ourselves, to each other, to nature, and to something greater than ourselves."
              )}</p>
            </div>

            <div className="space-y-4">
              <p>{copy(
                "Das ist der Aufbruch der ganzheitlichen Verbindung – eine Renaissance von Praktiken, die einst als alternativ abgetan wurden und heute als essenziell angenommen werden. Breathwork, Meditation, Integration von Pflanzenmedizin, somatische Heilung und Energiearbeit sind keine Randerscheinungen mehr; sie werden zur Grundlage dafür, wie bewusste Menschen ihr Leben gestalten.",
                "This is the boom of holistic connection—a renaissance of practices once dismissed as alternative, now embraced as essential. Breathwork, meditation, plant medicine integration, somatic healing, and energy work are no longer fringe; they're becoming foundational to how conscious individuals approach life."
              )}</p>
              <p>{copy(
                "Die Wellness-Ökonomie wird bis 2027 auf den europäischen Märkten voraussichtlich 1,2 Billionen Euro erreichen – doch diese Zahl erzählt nur einen Teil der Geschichte. Hinter diesen Zahlen steht eine tiefere Wahrheit: Millionen von Menschen entscheiden sich dafür, in ihre innere Transformation zu investieren, weil sie erkennen, dass äußerer Erfolg ohne inneren Frieden wenig bedeutet.",
                "The wellness economy is projected to reach €1.2 trillion across European markets by 2027, but this number tells only part of the story. Behind these figures lies a deeper truth: millions of people are choosing to invest in their inner transformation, recognizing that outer success means little without inner peace."
              )}</p>
              <p>{copy(
                "ORIVE steht im Herzen dieser Bewegung. Wir bauen nicht einfach nur eine Plattform – wir schaffen ein Ökosystem, in dem diejenigen, die Heilung begleiten, mit denen zusammenfinden, die Transformation suchen. Wo bewusste Unternehmerinnen und Unternehmer Angebote aufbauen können, die sowohl der persönlichen Erfüllung als auch der gemeinsamen Weiterentwicklung dienen.",
                "ORIVE exists at the heart of this movement. We're not just building a platform—we're nurturing an ecosystem where those who facilitate healing can connect with those seeking transformation. Where conscious entrepreneurs can build businesses that serve both personal fulfillment and collective evolution."
              )}</p>
            </div>

            <div className="space-y-4">
              <p>{copy(
                "Das alte Paradigma lehrte Trennung – Geist vom Körper, Arbeit vom Sinn, Erfolg von Erfüllung. Das neue Paradigma erkennt Einheit. Unsere körperliche Gesundheit spiegelt unseren emotionalen Zustand wider. Unser beruflicher Erfolg reflektiert unsere innere Ausrichtung. Unsere äußere Welt formt sich aus unserer inneren Landschaft.",
                "The old paradigm taught separation—mind from body, work from spirit, success from fulfillment. The new paradigm recognizes unity. Our physical health reflects our emotional state. Our business success mirrors our internal alignment. Our outer world manifests our inner landscape."
              )}</p>
              <p>{copy(
                "Bei diesem Wandel geht es nicht darum, Schulmedizin oder klassisches Unternehmertum abzulehnen – sondern darum, über ihre Grenzen hinauszuwachsen. Es geht darum, altes Wissen mit moderner Innovation zu verbinden. Und darum, Leben und Unternehmen zu gestalten, die das gesamte Spektrum menschlicher Erfahrung würdigen.",
                "This transformation isn't about rejecting conventional medicine or traditional business—it's about expanding beyond their limitations. It's about integrating ancient wisdom with modern innovation. It's about building lives and businesses that honor the full spectrum of human experience."
              )}</p>
              <p>{copy(
                "Bei ORIVE glauben wir: Wenn Menschen heilen und im Einklang mit ihrer eigenen Wahrheit leben, schaffen sie ganz natürlich Wert für andere. Wenn Unternehmerinnen und Unternehmer aus Authentizität statt nach starren Formeln handeln, entstehen Angebote, die berühren und Bestand haben. Das ist das Fundament einer bewussten Wirtschaft – einer Wirtschaft, in der Wohlstand und Sinn Hand in Hand gehen.",
                "At ORIVE, we believe that when individuals heal and align with their truth, they naturally create value for others. When entrepreneurs build from authenticity rather than formula, they create businesses that resonate and endure. This is the foundation of a conscious economy—one where prosperity and purpose dance together."
              )}</p>
            </div>

            <div className="my-8 border-y border-slate-200/80 py-8 dark:border-white/10">
              <p className="text-center leading-relaxed">
                <span className="mb-3 block text-sm font-normal uppercase tracking-widest text-slate-400 dark:text-white/50">
                  {copy("immer daran denken", "always remember")}
                </span>
                <span className="block bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl lg:text-6xl">
                  {copy("Deine Reise zählt.", "Your Journey Matters.")}
                </span>
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-[#01223F] dark:text-white">
                {copy("Warum es ORIVE gibt", "Why ORIVE exists")}
              </h2>
              <p>{copy(
                "Immer mehr Menschen suchen nach bewussten Wegen, um mit Stress, Schlaf und ihrer Gesundheit umzugehen – durch Atemarbeit, Meditation, Kälte, Klang und Bewegung. Doch genau diese Angebote sind heute über unzählige Websites, Instagram-Profile und Ticketportale verstreut und schwer zu finden.",
                "More and more people are looking for conscious ways to navigate stress, sleep, and health—through breathwork, meditation, cold exposure, sound, and movement. Yet these offers are scattered across countless websites, Instagram profiles, and ticket platforms, making them hard to discover."
              )}</p>
              <p>{copy(
                "ORIVE bringt diese Welt an einem Ort zusammen: als europäisches Verzeichnis für Facilitators und ihre Sessions, Workshops und Retreats – einfach durchsuchbar nach Ort, Praxis und Termin.",
                "ORIVE brings this world together in one place: a European directory of facilitators and their sessions, workshops, and retreats—easily searchable by place, practice, and date."
              )}</p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-7xl border-t border-slate-200/80 px-6 pt-12 dark:border-white/10 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-4">
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#017F80] dark:text-[#00CDAC]">{copy("Für Suchende", "For seekers")}</p>
              <h2 className="mb-8 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-[#01223F] dark:text-white lg:text-4xl">
                {copy("So findest du die passende Begleitung", "How to find the right guidance")}
              </h2>
              <div className="space-y-6">
                {points.map(({ icon: Icon, t, d }) => (
                  <div key={t} className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-[#00CDAC]/25 bg-[#00CDAC]/10">
                      <Icon className="h-4 w-4 text-[#00A88E]" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-semibold text-[#01223F] dark:text-white">{t}</h3>
                      <p className="text-sm leading-relaxed text-slate-500 dark:text-white/60">{d}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button size="lg" className="mt-8 rounded-full bg-[#00CDAC] text-white hover:bg-[#02AAB0]" asChild>
                <Link href="/facilitators">
                  {copy("Facilitators entdecken", "Discover facilitators")} <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="-mx-2 sm:mx-0 lg:col-span-8">
              <EuropeFacilitatorMap />
            </div>
          </div>
        </div>
      </div>
    </Layout>;
};
export default About;
