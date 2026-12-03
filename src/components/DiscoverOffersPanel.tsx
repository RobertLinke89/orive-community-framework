"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, Wind, Sun, Flower2, Radio, Waves, Brain, Smile, Compass, Flame, Snowflake, Droplets, Hand, ArrowRight } from "lucide-react";
import { TetrisCatalog } from "@/components/TetrisCatalog";
import { EMPTY_DISCOVERY, matchesDiscovery, type DiscoverySearch } from "@/components/DiscoverySearchBar";
import { OfferFeedStatus, useOfferFeed } from "@/components/OfferFeed";
import { catalogOfferings } from "@/data/catalogOfferings";
import { type PublicOffering } from "@/hooks/usePublicOfferings";
import { useOriveInventory } from "@/hooks/useOriveInventory";
import { isRealOfferingImage } from "@/lib/imageUrl";
import { interleaveCatalog, isRetreat, seededShuffle } from "@/lib/catalogLayout";
import { offeringSpan } from "@/lib/offeringSpan";

const CATEGORY_META = [
  { id: "Breathwork", label: "Breathwork", labelEn: "Breathwork", icon: Wind },
  { id: "Yoga", label: "Yoga", labelEn: "Yoga", icon: Sun },
  { id: "Ice Bathing", label: "Eisbaden", labelEn: "Ice bath", icon: Snowflake },
  { id: "Sound Healing", label: "Klang", labelEn: "Sound", icon: Radio },
  { id: "Meditation", label: "Meditation", labelEn: "Meditation", icon: Flower2 },
  { id: "BodyWork", label: "Körperarbeit", labelEn: "Bodywork", icon: Hand },
  { id: "Life Coaching", label: "Coaching", labelEn: "Coaching", icon: Brain },
  { id: "Personal Coaching", label: "Personal Coaching", labelEn: "Personal Coaching", icon: Brain },
  { id: "Mindfulness", label: "Achtsamkeit", labelEn: "Mindfulness", icon: Smile },
  { id: "Spiritual Growth", label: "Spiritualität", labelEn: "Spirituality", icon: Compass },
  { id: "Sauna & Heat", label: "Sauna", labelEn: "Sauna", icon: Flame },
  { id: "Kambo", label: "Kambo", labelEn: "Kambo", icon: Droplets },
  { id: "Cold Therapy", label: "Kältetherapie", labelEn: "Cold therapy", icon: Waves },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Breathwork: ["breathwork", "atemarbeit", "pranayama", "wim hof", "holotropic", "conscious breathing", "breath", "atem"],
  Yoga: ["yoga", "vinyasa", "yin yoga", "kundalini", "ashtanga", "hatha", "flow", "nidra", "asana"],
  Meditation: ["meditation", "zen", "vipassana", "stille", "mindfulness meditation", "zazen", "kriya"],
  "Sound Healing": ["sound healing", "sound bath", "sound", "klangschale", "gong", "frequency", "crystal bowl", "singing bowl", "klang"],
  "Cold Therapy": ["eisbaden", "eisbad", "ice bath", "icebath", "cold plunge", "kaltwasser", "kältetraining", "kältetherapie", "cryo", "wim hof"],
  "Ice Bathing": ["eisbaden", "eisbad", "ice bath", "icebath", "ice-bath", "ice bathing", "cold plunge", "kaltwasser", "kältetraining", "kaeltetraining", "kältetherapie", "kaeltetherapie", "wim hof", "wimhof", "cold exposure", "winterschwimmen", "eistauchen", "kaltbad", "cryo", "ijsbad"],
  "Life Coaching": ["life coaching", "coaching", "coach", "mentoring", "mindset", "leadership", "career", "executive"],
  "Personal Coaching": ["personal coaching", "life coaching", "coaching", "coach", "mentoring", "mindset"],
  BodyWork: ["bodywork", "körperarbeit", "massage", "reiki", "somatic", "fascia", "craniosacral", "tre", "shiatsu", "polyvagal"],
  Mindfulness: ["mindfulness", "achtsamkeit", "mbsr", "stress reduction", "präsenz", "inner peace", "shinrin", "forest bathing"],
  "Spiritual Growth": ["spiritual growth", "spiritual", "spirituality", "shamanic", "energy healing", "chakra", "ceremony", "cacao", "fire ceremony", "shadow work", "kundalini activation"],
  "Sauna & Heat": ["sauna", "aufguss", "heat", "schwitzhütte", "schwitzhuette", "sweat lodge", "dampfbad", "hammam", "infrarot", "infrared"],
  Kambo: ["kambo", "kambô", "sapo", "frog medicine", "froschgift"],
};

function matchesCategory(
  item: { title?: string; name?: string; tags?: string[]; description?: string | null; bio?: string; category?: string },
  selectedCategory: string
): boolean {
  if (!selectedCategory || selectedCategory === "all") return true;
  const keywords = CATEGORY_KEYWORDS[selectedCategory] || [selectedCategory.toLowerCase()];
  const text = [
    item.title || item.name || "",
    item.description || item.bio || "",
    item.category || "",
    ...(item.tags || []),
  ]
    .join(" ")
    .toLowerCase();
  return keywords.some((kw) => text.includes(kw));
}

function isPastOffering(offering: {
  title?: string;
  tags?: string[] | null;
  duration?: number | string | null;
  start_at?: string | null;
  end_at?: string | null;
  type?: string;
}): boolean {
  const end = offeringSpan(offering).end;
  if (!end) return false;
  return end.getTime() < Date.now() - 3600 * 1000;
}

function asTagList(tags: unknown): string[] {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag)).filter(Boolean);
  if (typeof tags === "string") {
    return tags
      .split(/[,|/]/)
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
}

function withDisplayType(item: PublicOffering): PublicOffering {
  const tags = asTagList(item.tags);
  const normalized: PublicOffering = {
    ...item,
    title: item.title || "Untitled offering",
    tags,
    price: item.price == null ? null : String(item.price),
  };
  if (normalized.type === "individual") return normalized;
  const text = `${normalized.title} ${tags.join(" ")}`.toLowerCase();
  if (/retreat|weekend|immersion|festival|party/.test(text)) {
    return normalized.type === "event" ? normalized : { ...normalized, type: "event" };
  }
  if (/circle|class|weekly|community|workshop|masterclass/.test(text) || (normalized.capacity && normalized.capacity <= 16)) {
    return normalized.type === "group" ? normalized : { ...normalized, type: "group" };
  }
  return normalized;
}

export function DiscoverOffersPanel({
  q,
  cat,
  city,
  lang,
  facilitatorsHref,
  matchingFacilitatorsCount,
}: {
  q: string;
  cat: string;
  city: string;
  lang: "de" | "en";
  facilitatorsHref: string;
  matchingFacilitatorsCount: number;
}) {
  const isDe = lang === "de";
  const selectedCategory = cat || "all";
  const discovery: DiscoverySearch = useMemo(
    () => ({
      ...EMPTY_DISCOVERY,
      query: q,
      location: city,
    }),
    [q, city]
  );

  const [rotationSeed, setRotationSeed] = useState(0);
  useEffect(() => {
    setRotationSeed(Math.floor(Math.random() * 0x7fffffff) || 1);
  }, []);

  const { offerings: oriveOfferings } = useOriveInventory();

  const normalizedCatalog = useMemo(
    () => catalogOfferings.filter((item) => isRealOfferingImage(item.image_url)).map(withDisplayType),
    []
  );

  const catalogPool = useMemo(() => {
    return normalizedCatalog.filter((item) => {
      if (selectedCategory !== "all" && !matchesCategory(item, selectedCategory)) return false;
      return matchesDiscovery(item, discovery);
    });
  }, [normalizedCatalog, selectedCategory, discovery]);

  const categorizedOfferings = useMemo(() => {
    const cats = selectedCategory === "all"
      ? CATEGORY_META
      : CATEGORY_META.filter((c) => c.id === selectedCategory);

    const groups = cats
      .map((c, idx) => {
        const matched = catalogPool.filter((item) => matchesCategory(item, c.id));
        const upcoming = matched.filter((item) => !isPastOffering(item) || isRetreat(item));
        const base = upcoming.length >= 4 ? upcoming : matched;
        const pool = rotationSeed ? seededShuffle(base, rotationSeed + idx * 7919) : base;
        return {
          id: c.id,
          label: isDe ? c.label : c.labelEn,
          icon: c.icon,
          offerings: interleaveCatalog(pool, selectedCategory === "all" ? 8 : 24),
        };
      })
      .filter((g) => g.offerings.length > 0);

    const rotatedGroups =
      rotationSeed && selectedCategory === "all" ? seededShuffle(groups, rotationSeed ^ 0x5bd1e995) : groups;

    const bookable = oriveOfferings.filter((item) => {
      if (selectedCategory !== "all" && !matchesCategory(item, selectedCategory)) return false;
      return matchesDiscovery(item, discovery);
    });

    if (bookable.length > 0) {
      return [{ id: "orive", label: isDe ? "Auf ORIVE buchen" : "Book on ORIVE", icon: Sparkles, offerings: bookable }, ...rotatedGroups];
    }
    return rotatedGroups;
  }, [catalogPool, discovery, selectedCategory, oriveOfferings, rotationSeed, isDe]);

  // Note: when a free-text query `q` is set, the generic directory offer feed doesn't filter by `q`,
  // so we only append the feed when there is no free-text query (or filter feed tiles client-side by `q`).
  const offerFeed = useOfferFeed({
    enabled: true,
    de: isDe,
    categoryId: selectedCategory,
    city,
  });

  const filteredFeedTiles = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return offerFeed.tiles;
    return offerFeed.tiles.filter((tile) => {
      const hay = `${tile.title} ${tile.categoryLabel} ${tile.offering.location || ""} ${tile.offering.facilitator_name || ""}`.toLowerCase();
      return hay.includes(query);
    });
  }, [offerFeed.tiles, q]);

  const fmt = (n: number) => n.toLocaleString(isDe ? "de-DE" : "en-GB");

  const emptyRescue = (
    <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-white/10 dark:bg-white/[0.03]">
      <p className="text-sm font-medium text-slate-700 dark:text-white/80">
        {city && selectedCategory !== "all"
          ? isDe
            ? `Für diese Kategorie gibt es in ${city} gerade keine konkreten Termine im Feed.`
            : `There are no scheduled offers in this category in ${city} right now.`
          : city
            ? isDe
              ? `In ${city} sind gerade keine konkreten Termine im Angebots-Feed.`
              : `No scheduled offers in ${city} in the feed right now.`
            : isDe
              ? "Zu diesen Filtern gibt es gerade keine konkreten Termine im Angebots-Feed."
              : "No scheduled offers match these filters right now."}
      </p>
      {matchingFacilitatorsCount > 0 ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-white/55">
          {isDe
            ? `Aber wir haben ${fmt(matchingFacilitatorsCount)} passende Facilitators für deine Auswahl gefunden.`
            : `However, we found ${fmt(matchingFacilitatorsCount)} matching facilitators for your selection.`}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={facilitatorsHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#00CDAC] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#02AAB0]"
        >
          {matchingFacilitatorsCount > 0
            ? isDe
              ? `${fmt(matchingFacilitatorsCount)} passende Facilitators ansehen`
              : `View ${fmt(matchingFacilitatorsCount)} matching facilitators`
            : isDe
              ? "Zu den Facilitators wechseln"
              : "Switch to facilitators"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div data-offer-feed aria-busy={offerFeed.status === "loading"}>
      <TetrisCatalog
        groups={categorizedOfferings}
        tail={filteredFeedTiles}
        onTailFail={offerFeed.onFail}
        pending={!filteredFeedTiles.length && !categorizedOfferings.length && offerFeed.status !== "end" && offerFeed.status !== "error"}
        empty={emptyRescue}
      />
      <OfferFeedStatus feed={offerFeed} />
    </div>
  );
}
