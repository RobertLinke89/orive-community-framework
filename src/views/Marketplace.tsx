"use client";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo, useRef, useEffect } from 'react';

import { TetrisCatalog } from '@/components/TetrisCatalog';
import { EMPTY_DISCOVERY, matchesDiscovery, type DiscoverySearch } from '@/components/DiscoverySearchBar';
import { HeroConciergeChat, HeroDirectoryBadge } from '@/components/HeroConciergeChat';
import { CategoryFacilitators, directoryCatsFor } from '@/components/directory/CategoryFacilitators';
import { OfferFeedStatus, useOfferFeed } from '@/components/OfferFeed';
import { interleaveCatalog, isRetreat, seededShuffle } from '@/lib/catalogLayout';
import { offeringSpan } from '@/lib/offeringSpan';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Search, SlidersHorizontal, X, MapPin, Tag, DollarSign, Star, ChevronDown, Check, RotateCcw, ArrowUpDown, Sparkles, Wind, Sun, Flower2, Radio, Brain, Waves, Smile, Compass, ChevronLeft, ChevronRight, ArrowRight, ArrowUpRight, Flame, Globe2, Snowflake, Droplets, Hand, Users } from 'lucide-react';
import { AirbnbFilterModal, type CountryFacet, type HomeFilterState } from '@/components/AirbnbFilterModal';
import { HomeFacilitatorsGrid } from '@/components/HomeFacilitatorsGrid';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Layout } from '@/components/Layout';
import { type FilterState } from '@/components/ProfilesFilter';
import { catalogOfferings } from '@/data/catalogOfferings';
import { type PublicOffering } from '@/hooks/usePublicOfferings';
import { useOriveInventory } from '@/hooks/useOriveInventory';
import { isRealOfferingImage } from '@/lib/imageUrl';
import { countries, specialties, priceRanges, ratingOptions } from '@/data/countries';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { ZenBackgroundAnimation } from '@/components/ZenBackgroundAnimation';
import { useLanguage } from '@/hooks/useLanguage';

const quickCategories = [
  { id: 'all', label: 'Alle', labelEn: 'All', icon: Sparkles },
  { id: 'Breathwork', label: 'Breathwork', labelEn: 'Breathwork', icon: Wind },
  { id: 'Yoga', label: 'Yoga', labelEn: 'Yoga', icon: Sun },
  { id: 'Meditation', label: 'Meditation', labelEn: 'Meditation', icon: Flower2 },
  { id: 'Sound Healing', label: 'Klangheilung', labelEn: 'Sound healing', icon: Radio },
  { id: 'Cold Therapy', label: 'Kältetherapie', labelEn: 'Cold therapy', icon: Waves },
  { id: 'Life Coaching', label: 'Coaching', labelEn: 'Coaching', icon: Brain },
  { id: 'BodyWork', label: 'Körperarbeit', labelEn: 'Bodywork', icon: Waves },
  { id: 'Mindfulness', label: 'Achtsamkeit', labelEn: 'Mindfulness', icon: Smile },
  { id: 'Spiritual Growth', label: 'Spiritualität', labelEn: 'Spirituality', icon: Compass },
  { id: 'Somatic Therapy', label: 'Somatik', labelEn: 'Somatics', icon: Brain },
  { id: 'Cacao & Ceremony', label: 'Zeremonien', labelEn: 'Ceremonies', icon: Flame },
  { id: 'Retreats', label: 'Retreats', labelEn: 'Retreats', icon: Globe2 },
];

// Hero city chips: the 8 cities with the most offers in the homepage feed (directory_search.city, all spellings),
// measured 2026-11-24: Amsterdam 30, Zürich 30, Berlin 24, Dublin 24, Wien 23, Hamburg 21, Brüssel 21, Helsinki 20.
const HERO_CITIES: { location: string; de: string; en: string }[] = [
  { location: "Amsterdam", de: "Amsterdam", en: "Amsterdam" },
  { location: "Zurich", de: "Zürich", en: "Zurich" },
  { location: "Berlin", de: "Berlin", en: "Berlin" },
  { location: "Dublin", de: "Dublin", en: "Dublin" },
  { location: "Vienna", de: "Wien", en: "Vienna" },
  { location: "Hamburg", de: "Hamburg", en: "Hamburg" },
  { location: "Brussels", de: "Brüssel", en: "Brussels" },
  { location: "Helsinki", de: "Helsinki", en: "Helsinki" },
];

// Landing / Airbnb-style icon bar: only real directory categories.
const iconCategories = [
  { id: 'all', label: 'Alle', labelEn: 'All', icon: Sparkles },
  { id: 'Breathwork', label: 'Breathwork', labelEn: 'Breathwork', icon: Wind },
  { id: 'Yoga', label: 'Yoga', labelEn: 'Yoga', icon: Sun },
  { id: 'Ice Bathing', label: 'Eisbaden', labelEn: 'Ice bath', icon: Snowflake },
  { id: 'Sound Healing', label: 'Klang', labelEn: 'Sound', icon: Radio },
  { id: 'Meditation', label: 'Meditation', labelEn: 'Meditation', icon: Flower2 },
  { id: 'BodyWork', label: 'Körperarbeit', labelEn: 'Bodywork', icon: Hand },
  { id: 'Life Coaching', label: 'Coaching', labelEn: 'Coaching', icon: Brain },
  { id: 'Mindfulness', label: 'Achtsamkeit', labelEn: 'Mindfulness', icon: Smile },
  { id: 'Spiritual Growth', label: 'Spiritualität', labelEn: 'Spirituality', icon: Compass },
  { id: 'Sauna & Heat', label: 'Sauna', labelEn: 'Sauna', icon: Flame },
  { id: 'Kambo', label: 'Kambo', labelEn: 'Kambo', icon: Droplets },
];

// Semantic keyword mapping to guarantee accurate category matching
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Breathwork': ['breathwork', 'atemarbeit', 'pranayama', 'wim hof', 'holotropic', 'conscious breathing', 'breath', 'atem'],
  'Yoga': ['yoga', 'vinyasa', 'yin yoga', 'kundalini', 'ashtanga', 'hatha', 'flow', 'nidra', 'asana'],
  'Meditation': ['meditation', 'zen', 'vipassana', 'stille', 'mindfulness meditation', 'zazen', 'kriya'],
  'Sound Healing': ['sound healing', 'sound bath', 'sound', 'klangschale', 'gong', 'frequency', 'crystal bowl', 'singing bowl', 'klang'],
  'Cold Therapy': ['eisbaden', 'eisbad', 'ice bath', 'icebath', 'cold plunge', 'kaltwasser', 'kältetraining', 'kältetherapie', 'cryo', 'wim hof'],
  'Life Coaching': ['life coaching', 'coaching', 'coach', 'mentoring', 'mindset', 'leadership', 'career', 'executive'],
  'BodyWork': ['bodywork', 'körperarbeit', 'massage', 'reiki', 'somatic', 'fascia', 'craniosacral', 'tre', 'shiatsu', 'polyvagal'],
  'Mindfulness': ['mindfulness', 'achtsamkeit', 'mbsr', 'stress reduction', 'präsenz', 'inner peace', 'shinrin', 'forest bathing'],
  'Spiritual Growth': ['spiritual growth', 'spiritual', 'spirituality', 'shamanic', 'energy healing', 'chakra', 'ceremony', 'cacao', 'fire ceremony', 'shadow work', 'kundalini activation'],
  'Somatic Therapy': ['somatic', 'nervensystem', 'nervous system', 'tre', 'polyvagal', 'trauma', 'somatic experiencing'],
  'Cacao & Ceremony': ['cacao', 'kakao', 'ceremony', 'singing circle', 'zeremonie', 'singkreis'],
  'Retreats': ['retreat', 'auszeit', 'weekend', 'mallorca', 'ibiza', 'algarve', 'alpen', 'toscana', 'toskana'],
  'Ice Bathing': ['eisbaden', 'eisbad', 'ice bath', 'icebath', 'ice-bath', 'ice bathing', 'cold plunge', 'kaltwasser', 'kältetraining', 'kaeltetraining', 'kältetherapie', 'kaeltetherapie', 'wim hof', 'wimhof', 'cold exposure', 'winterschwimmen', 'eistauchen', 'kaltbad', 'cryo', 'ijsbad'],
  'Sauna & Heat': ['sauna', 'aufguss', 'heat', 'schwitzhütte', 'schwitzhuette', 'sweat lodge', 'dampfbad', 'hammam', 'infrarot', 'infrared'],
  'Kambo': ['kambo', 'kambô', 'sapo', 'frog medicine', 'froschgift'],
};

/**
 * Checks if an item (facilitator, session, event) matches the selected category
 */
function matchesCategory(
  item: { title?: string; name?: string; tags?: string[]; description?: string | null; bio?: string; category?: string; [key: string]: any },
  selectedCategory: string
): boolean {
  if (!selectedCategory || selectedCategory === 'all') return true;
  const keywords = CATEGORY_KEYWORDS[selectedCategory] || [selectedCategory.toLowerCase()];
  const text = [
    item.title || item.name || '',
    item.description || item.bio || '',
    (item as any).category || '',
    ...(item.tags || [])
  ].join(' ').toLowerCase();

  return keywords.some(kw => text.includes(kw));
}

/**
 * Prunes expired past events from the overview (1-hour grace period for active events)
 */
function isPastOffering(offering: { title?: string; tags?: string[] | null; duration?: number | string | null; start_at?: string | null; end_at?: string | null; type?: string }): boolean {
  const end = offeringSpan(offering).end;
  if (!end) return false;
  return end.getTime() < (Date.now() - 3600 * 1000);
}

function asTagList(tags: unknown): string[] {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag)).filter(Boolean);
  if (typeof tags === 'string') {
    return tags.split(/[,|/]/).map((tag) => tag.trim()).filter(Boolean);
  }
  return [];
}

function withDisplayType(item: PublicOffering): PublicOffering {
  const tags = asTagList(item.tags);
  const normalized: PublicOffering = {
    ...item,
    title: item.title || 'Untitled offering',
    tags,
    price: item.price == null ? null : String(item.price),
  };
  if (normalized.type === 'individual') return normalized;
  const text = `${normalized.title} ${tags.join(' ')}`.toLowerCase();
  if (/retreat|weekend|immersion|festival|party/.test(text)) {
    return normalized.type === 'event' ? normalized : { ...normalized, type: 'event' };
  }
  if (/circle|class|weekly|community|workshop|masterclass/.test(text) || (normalized.capacity && normalized.capacity <= 16)) {
    return normalized.type === 'group' ? normalized : { ...normalized, type: 'group' };
  }
  return normalized;
}

const extractPrice = (priceStr: string | null | undefined): number => {
  if (!priceStr) return 0;
  const s = String(priceStr);
  const match = s.match(/€\s*(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
};

// Helper function to extract country from location
const extractCountry = (location: string): string => {
  const parts = location.split(',');
  return parts.length > 1 ? parts[parts.length - 1].trim() : location;
};

// Desktop only (>=1024px): large generational figures as a soft background layer behind a light veil.
function HeroGenerationsBackdrop() {
  const groups = [
    { side: 'left' as const, imgs: ['/hero-woman-ancestor.webp?v=7', '/hero-woman-elder.webp?v=7', '/hero-woman-desk.webp?v=7'] },
    { side: 'right' as const, imgs: ['/hero-man-desk.webp?v=7', '/hero-man-elder.webp?v=7', '/hero-man-ancestor.webp?v=7'] },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0 hidden select-none overflow-hidden lg:block">
      {groups.map((g) => (
        <div
          key={g.side}
          className={cn(
            "absolute bottom-[-4%] flex h-[76%] items-end",
            g.side === 'left'
              ? "left-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_94%),linear-gradient(to_right,transparent,black_6%)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
              : "right-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_94%),linear-gradient(to_left,transparent,black_6%)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
          )}
        >
          {g.imgs.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              className={cn(
                "relative h-full w-auto max-w-none shrink-0 object-contain object-bottom",
                i > 0 && "-ml-[6.5vw]",
                g.side === 'left' ? ["z-0", "z-[1]", "z-[2]"][i] : ["z-[2]", "z-[1]", "z-0"][i]
              )}
            />
          ))}
        </div>
      ))}
      {/* veil: light overall, stronger toward the centre where headline, input and chips sit */}
      <div className="absolute inset-0 z-[5] bg-white/60 dark:bg-[#01223F]/60" />
      <div className="absolute inset-0 z-[6] bg-[radial-gradient(ellipse_42%_70%_at_50%_45%,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0.75)_55%,rgba(255,255,255,0)_100%)] dark:bg-[radial-gradient(ellipse_42%_70%_at_50%_45%,rgba(1,34,63,0.92)_0%,rgba(1,34,63,0.7)_55%,rgba(1,34,63,0)_100%)]" />
    </div>
  );
}

function AncestorLineage({
  side,
  present,
  elder,
  ancestor,
  presentAlt,
}: {
  side: 'left' | 'right';
  present: string;
  elder: string;
  ancestor: string;
  presentAlt: string;
}) {
  const isLeft = side === 'left';
  const figures = isLeft
    ? [
        { src: ancestor, alt: '', height: 'h-[58%] sm:h-[62%] lg:h-[65%]', tone: 'opacity-55 sm:opacity-65 dark:opacity-35 sm:dark:opacity-45', z: 'z-0', overlap: '-mr-8 sm:-mr-10 lg:-mr-12 xl:-mr-14' },
        { src: elder, alt: '', height: 'h-[68%] sm:h-[72%] lg:h-[76%]', tone: 'opacity-70 sm:opacity-80 dark:opacity-45 sm:dark:opacity-55', z: 'z-[1]', overlap: '-mr-10 sm:-mr-12 lg:-mr-14 xl:-mr-16' },
        { src: present, desk: isLeft ? '/hero-woman-desk.webp' : '/hero-man-desk.webp', alt: presentAlt, height: 'h-full', tone: 'opacity-90 dark:opacity-75', z: 'z-[2]', overlap: '' },
      ]
    : [
        { src: present, desk: isLeft ? '/hero-woman-desk.webp' : '/hero-man-desk.webp', alt: presentAlt, height: 'h-full', tone: 'opacity-90 dark:opacity-75', z: 'z-[2]', overlap: '-mr-10 sm:-mr-12 lg:-mr-14 xl:-mr-16' },
        { src: elder, alt: '', height: 'h-[74%] sm:h-[80%] lg:h-[86%]', tone: 'opacity-70 sm:opacity-80 dark:opacity-45 sm:dark:opacity-55', z: 'z-[1]', overlap: '-mr-8 sm:-mr-10 lg:-mr-12 xl:-mr-14' },
        { src: ancestor, alt: '', height: 'h-[58%] sm:h-[64%] lg:h-[68%]', tone: 'opacity-55 sm:opacity-65 dark:opacity-35 sm:dark:opacity-45', z: 'z-0', overlap: '' },
      ];

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-0 hidden w-max select-none sm:block lg:!hidden",
        // Lift so chests sit behind the search field, not hanging fully below it.
        "-top-10 sm:-top-14 md:-top-16 lg:top-1/2 lg:-translate-y-[58%]",
        isLeft
          ? "right-[calc(100%-4rem)] md:right-[calc(100%-5rem)] lg:right-auto lg:left-[calc((100%-100vw)/2+1vw)]"
          : "left-[calc(100%-4rem)] md:left-[calc(100%-5rem)] lg:left-auto lg:right-[calc((100%-100vw)/2+1vw)]"
      )}
      aria-hidden
    >
      <motion.div
        initial={{ opacity: 0, x: isLeft ? -14 : 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.05, ease: "easeOut" }}
        className="relative isolate flex h-[150px] w-max items-end lg:gap-1.5 sm:h-[180px] md:h-[210px] lg:h-[100px] xl:h-[112px] min-[1440px]:h-[145px] 2xl:h-[158px] min-[1800px]:h-[205px] min-[1900px]:h-[225px]"
      >
        {figures.map((figure: { src: string; desk?: string; alt: string; height: string; tone: string; z: string; overlap: string }) => (
          <picture key={figure.src} className="contents">
          {/* desktop: tightly cropped version so all three figures have the same person scale */}
          {figure.desk ? <source media="(min-width: 1024px)" srcSet={figure.desk} /> : null}
          <img
            src={figure.src}
            alt={figure.alt}
            className={cn(
              "relative max-w-none shrink-0 object-contain object-bottom drop-shadow-sm [mask-image:linear-gradient(to_bottom,black_86%,transparent)] dark:[mask-image:linear-gradient(to_bottom,black_80%,transparent)]",
              figure.height,
              figure.tone,
              figure.z,
              figure.overlap,
              // desktop: three equal figures side by side on one baseline (no stagger, no overlap)
              "lg:!h-full lg:!m-0 lg:!opacity-90 lg:dark:!opacity-80"
            )}
          />
          </picture>
        ))}
      </motion.div>
    </div>
  );
}

function CategoryIconBar({
  categories,
  selected,
  onSelect,
  isDe,
  activeTab = "offers",
  onTabChange,
  facTotal,
  activeFilterCount = 0,
  filterOpen = false,
  onOpenFilter,
}: {
  categories: typeof iconCategories;
  selected: string;
  onSelect: (id: string) => void;
  isDe: boolean;
  activeTab?: "offers" | "facilitators";
  onTabChange?: (tab: "offers" | "facilitators") => void;
  facTotal?: number | null;
  activeFilterCount?: number;
  filterOpen?: boolean;
  onOpenFilter?: () => void;
}) {
  // Swipe widths (< lg): the list is rendered 3x and scrollLeft is moved by exactly one set width
  // near the edges, so the bar loops endlessly (after Kambo comes Alle again). The jump lands on an
  // identical pixel position, so it is invisible. On lg+ only the middle copy is shown, spread evenly.
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    let setWidth = 0;
    let idle: ReturnType<typeof setTimeout> | null = null;
    const measure = () => {
      const a = el.querySelector<HTMLElement>('[data-cat-copy="0"]');
      const b = el.querySelector<HTMLElement>('[data-cat-copy="1"]');
      setWidth = a && b ? b.offsetLeft - a.offsetLeft : 0;
    };
    const loops = () => setWidth > 0 && el.scrollWidth > el.clientWidth + 1;
    const recenter = (hardOnly: boolean) => {
      if (!loops()) return;
      const x = el.scrollLeft;
      const lo = hardOnly ? 24 : setWidth * 0.5;
      const hi = hardOnly ? el.scrollWidth - el.clientWidth - 24 : setWidth * 1.5;
      if (x < lo) el.scrollLeft = x + setWidth;
      else if (x > hi) el.scrollLeft = x - setWidth;
    };
    const start = () => {
      measure();
      if (loops()) el.scrollLeft = setWidth;
      else el.scrollLeft = 0;
    };
    const onScroll = () => {
      // only hard edges while momentum is running (keeps iOS momentum), full recenter once idle
      recenter(true);
      if (idle) clearTimeout(idle);
      idle = setTimeout(() => recenter(false), 140);
    };
    start();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => start()) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      if (idle) clearTimeout(idle);
    };
  }, [categories.length]);

  const tabSwitcher = onTabChange ? (
    <div
      role="tablist"
      aria-label={isDe ? "Ansicht wählen" : "Choose view"}
      className="inline-flex shrink-0 items-center rounded-full border border-slate-200/90 bg-slate-100/90 p-0.5 dark:border-white/15 dark:bg-white/[0.06]"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "offers"}
        onClick={() => onTabChange("offers")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
          activeTab === "offers"
            ? "bg-[#00CDAC] text-white shadow-sm"
            : "text-slate-600 hover:text-slate-900 dark:text-white/70 dark:hover:text-white"
        )}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden />
        <span>{isDe ? "Angebote" : "Offers"}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === "facilitators"}
        onClick={() => onTabChange("facilitators")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
          activeTab === "facilitators"
            ? "bg-[#00CDAC] text-white shadow-sm"
            : "text-slate-600 hover:text-slate-900 dark:text-white/70 dark:hover:text-white"
        )}
      >
        <Users className="h-3.5 w-3.5" aria-hidden />
        <span>Facilitators</span>
      </button>
    </div>
  ) : null;

  const filterButton = onOpenFilter ? (
    <button
      type="button"
      aria-expanded={filterOpen}
      onClick={onOpenFilter}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all",
        filterOpen || activeFilterCount > 0
          ? "border-[#00CDAC] bg-[#00CDAC]/15 text-[#017F80] dark:text-[#00CDAC]"
          : "border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 dark:border-white/15 dark:bg-white/[0.06] dark:text-white/80 dark:hover:border-white/30 dark:hover:text-white"
      )}
    >
      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
      <span>{isDe ? "Filter" : "Filters"}</span>
      {activeFilterCount > 0 ? (
        <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#00CDAC] px-1 text-[10px] font-bold text-white">
          {activeFilterCount}
        </span>
      ) : null}
    </button>
  ) : null;

  return (
    <div
      id="category-icon-bar"
      className="sticky top-16 z-40 scroll-mt-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#011B33]/95"
    >
      {/* Mobile/Tablet (< lg): Compact Airbnb-style control row above swipeable icons */}
      {(tabSwitcher || filterButton) ? (
        <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 px-4 py-2 dark:border-white/10 sm:px-6 lg:hidden">
          {tabSwitcher}
          {filterButton}
        </div>
      ) : null}

      <div className="lg:flex lg:items-center lg:gap-4 lg:px-10 xl:px-16">
        {/* Desktop left: Segmented Switch */}
        {tabSwitcher ? <div className="hidden lg:block">{tabSwitcher}</div> : null}

        {/* Center: Category Icon Bar */}
        <div
          ref={barRef}
          role="tablist"
          aria-label={isDe ? "Kategorien" : "Categories"}
          className="no-scrollbar flex min-w-0 flex-1 items-stretch gap-1 overflow-x-auto overscroll-x-contain px-4 sm:gap-2 sm:px-6 lg:justify-between lg:gap-0 lg:overflow-visible lg:px-0"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none", WebkitOverflowScrolling: "touch" }}
        >
          {[0, 1, 2].flatMap((copy) =>
            categories.map((cat, idx) => {
              const Icon = cat.icon;
              const isActive = selected === cat.id;
              const clone = copy !== 1;
              return (
                <button
                  key={`${copy}-${cat.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-hidden={clone ? true : undefined}
                  tabIndex={clone ? -1 : undefined}
                  data-cat-copy={idx === 0 ? String(copy) : undefined}
                  onClick={() => onSelect(cat.id)}
                  className={cn(
                    "group flex min-w-[64px] shrink-0 items-stretch justify-center px-1 pt-3 text-[11px] font-medium leading-none tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-[#00CDAC]/60 lg:min-w-0 lg:flex-1 lg:basis-0 lg:px-0.5",
                    clone && "lg:hidden"
                  )}
                >
                  <span
                    className={cn(
                      "flex flex-col items-center justify-end gap-1.5 border-b-2 px-1.5 pb-2.5 transition-colors",
                      isActive
                        ? "border-[#00CDAC] text-slate-900 dark:text-white"
                        : "border-transparent text-slate-500 group-hover:border-slate-300 group-hover:text-slate-800 dark:text-white/50 dark:group-hover:border-white/30 dark:group-hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5 transition-colors xl:h-6 xl:w-6",
                        isActive
                          ? "text-[#00CDAC]"
                          : "text-slate-400 group-hover:text-slate-600 dark:text-white/40 dark:group-hover:text-white/70"
                      )}
                      strokeWidth={1.6}
                    />
                    <span className="whitespace-nowrap">{isDe ? cat.label : cat.labelEn}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Desktop right: Airbnb Filter pill button */}
        {filterButton ? <div className="hidden lg:block">{filterButton}</div> : null}
      </div>
    </div>
  );
}

export function MarketplaceContent({

  initialSearchQuery = "",
  showCatalog = true,
  landingHero = false,
}: {
  initialSearchQuery?: string;
  /** Category chips + Tetris grid — marketplace only, not the landing hero. */
  showCatalog?: boolean;
  /** Home journey composition (figures + concierge). Can sit above the catalog. */
  landingHero?: boolean;
}) {
  const navigate = useRouter();
  // Read the query string after mount instead of useSearchParams(): useSearchParams forces the whole homepage
  // into client-only rendering (empty server HTML, no H1 for crawlers).
  const [searchParams, setSearchParams] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    setSearchParams(new URLSearchParams(window.location.search));
  }, []);
  const { language } = useLanguage();
  const isDe = language === 'de';
  const tabFromUrl = searchParams?.get('tab');
  const countryFromUrl = searchParams?.get('country');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [discovery, setDiscovery] = useState<DiscoverySearch>({
    ...EMPTY_DISCOVERY,
    query: initialSearchQuery,
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState('recent');
  useEffect(() => {
    if (tabFromUrl === 'sessions') {
      navigate.replace('/categories/all?type=individual');
      return;
    }
    if (tabFromUrl === 'events') {
      navigate.replace('/categories/all?type=event');
    }
  }, [tabFromUrl, navigate]);
  const [showOnlyCrawled, setShowOnlyCrawled] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [specialtyOpen, setSpecialtyOpen] = useState(false);
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const scrollCategories = (direction: 'left' | 'right') => {
    categoryScrollRef.current?.scrollBy({
      left: direction === 'left' ? -350 : 350,
      behavior: 'smooth',
    });
  };


  const [filters, setFilters] = useState<FilterState>({
    countries: countryFromUrl ? [countryFromUrl] : [],
    specialties: [],
    priceRange: {
      min: 0,
      max: Infinity
    },
    minRating: 0,
    verifiedOnly: false
  });

  useEffect(() => {
    if (!countryFromUrl) return;
    setFilters((prev) => {
      if (prev.countries.length === 1 && prev.countries[0] === countryFromUrl) return prev;
      return { ...prev, countries: [countryFromUrl] };
    });
    setCountryOpen(true);
  }, [countryFromUrl]);

  const syncCountryToUrl = (nextCountries: string[]) => {
    const params = new URLSearchParams(searchParams?.toString() || "");
    if (nextCountries.length === 1) {
      params.set("country", nextCountries[0]);
    } else {
      params.delete("country");
    }
    const qs = params.toString();
    navigate.replace(qs ? `/marketplace?${qs}` : "/marketplace", { scroll: false });
  };

  const filteredCountries = useMemo(() => {
    if (!countrySearch) return countries;
    return countries.filter(c => c.name.toLowerCase().includes(countrySearch.toLowerCase()));
  }, [countrySearch]);

  const toggleCountry = (name: string) => {
    const next = filters.countries.includes(name) ? filters.countries.filter(c => c !== name) : [...filters.countries, name];
    setFilters({ ...filters, countries: next });
    syncCountryToUrl(next);
  };
  const toggleSpecialty = (s: string) => {
    const next = filters.specialties.includes(s) ? filters.specialties.filter(x => x !== s) : [...filters.specialties, s];
    setFilters({ ...filters, specialties: next });
  };
  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (selectedCategory !== 'all') c++;
    if (filters.countries.length > 0) c++;
    if (filters.specialties.length > 0) c++;
    if (filters.priceRange.max < Infinity || filters.priceRange.min > 0) c++;
    if (filters.minRating > 0) c++;
    if (filters.verifiedOnly) c++;
    return c;
  }, [filters, selectedCategory]);
  const clearAllFilters = () => {
    setFilters({ countries: [], specialties: [], priceRange: { min: 0, max: Infinity }, minRating: 0, verifiedOnly: false });
    setSearchQuery('');
    setDiscovery(EMPTY_DISCOVERY);
    setSelectedCategory('all');
    syncCountryToUrl([]);
  };

  const { offerings: oriveOfferings } = useOriveInventory();

  const catalogPool = useMemo(() => {
    const seen = new Set<string>();
    const merged = catalogOfferings
      .map(withDisplayType)
      .filter(item => {
      if (!item?.id || seen.has(item.id)) return false;
      if (!isRealOfferingImage(item.image_url)) return false;
      seen.add(item.id);
      return true;
    });

    let result = merged.filter((item) => matchesDiscovery(item, discovery));
    if (filters.countries.length > 0) {
      result = result.filter(s => {
        const country = extractCountry(s.location || '');
        return filters.countries.some(c => country.toLowerCase().includes(c.toLowerCase()));
      });
    }
    if (filters.priceRange.min > 0 || filters.priceRange.max < Infinity) {
      result = result.filter(s => {
        const price = extractPrice(s.price || '');
        return price >= filters.priceRange.min && price <= filters.priceRange.max;
      });
    }
    if (filters.minRating > 0) {
      result = result.filter(s => typeof s.rating === 'number' && s.rating >= filters.minRating);
    }
    return result;
  }, [discovery, filters]);

  // Fair rotation: a fresh random seed per page load, applied after hydration (SSR/first paint use the plain order,
  // so there is no hydration mismatch; the catalog sits below the hero, so the one-time reorder is not visible).
  // Within one page view the seed stays fixed -> stable order while filtering/scrolling.
  const [rotationSeed, setRotationSeed] = useState(0);
  useEffect(() => {
    setRotationSeed((Math.floor(Math.random() * 0x7fffffff) || 1));
  }, []);

  const categorizedOfferings = useMemo(() => {
    const cats = quickCategories.filter(c =>
      selectedCategory === 'all' ? c.id !== 'all' : c.id === selectedCategory
    );
    const groups = cats.map((cat, catIndex) => {
      const matched = catalogPool.filter(item => matchesCategory(item, cat.id));
      const upcoming = matched.filter(item => !isPastOffering(item) || isRetreat(item));
      const base = upcoming.length >= 4 ? upcoming : matched;
      const pool = rotationSeed ? seededShuffle(base, rotationSeed + catIndex * 7919) : base;
      return {
        id: cat.id,
        label: isDe ? cat.label : cat.labelEn,
        icon: cat.icon,
        offerings: interleaveCatalog(pool, selectedCategory === 'all' ? 8 : 24),
      };
    }).filter((group) =>
      group.offerings.length > 0 || (!discovery.query && !discovery.location && !discovery.date && !discovery.dateTo)
    );

    // Rotate the category order too (only for "all"), so the lead tile is not always the same offer.
    const rotatedGroups = rotationSeed && selectedCategory === 'all' ? seededShuffle(groups, rotationSeed ^ 0x5bd1e995) : groups;

    const bookable = oriveOfferings.filter((item) => {
      if (selectedCategory !== 'all' && !matchesCategory(item, selectedCategory)) return false;
      return matchesDiscovery(item, discovery);
    });
    if (bookable.length > 0) {
      return [{ id: 'orive', label: 'Auf ORIVE buchen', icon: Sparkles, offerings: bookable }, ...rotatedGroups];
    }
    return rotatedGroups;
  }, [catalogPool, discovery, selectedCategory, oriveOfferings, rotationSeed, isDe]);

  const isLandingHero = landingHero || !showCatalog;

  // Airbnb-style unified homepage state (Angebote | Facilitators + Filter modal + URL sync)
  const [homeTab, setHomeTab] = useState<"offers" | "facilitators">("offers");
  const [homeFilters, setHomeFilters] = useState<HomeFilterState>({
    q: "",
    city: "",
    radius: 25,
    cc: "",
    offersOnly: false,
  });
  const [facPage, setFacPage] = useState(1);
  const [facTotal, setFacTotal] = useState<number | null>(null);
  const [countriesList, setCountriesList] = useState<CountryFacet[]>([]);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  // Sync initial URL query params into Airbnb homepage state on mount
  useEffect(() => {
    if (!searchParams || !isLandingHero) return;
    const urlTab = searchParams.get("tab") === "facilitators" ? "facilitators" : "offers";
    const urlCat = searchParams.get("cat") || searchParams.get("category") || "all";
    const urlCity = searchParams.get("city") || searchParams.get("location") || "";
    const urlQ = searchParams.get("q") || "";
    const urlRadius = Number(searchParams.get("radius") || 25) || 25;
    const urlCc = searchParams.get("cc") || "";
    const urlOffers = searchParams.get("offers") === "1";
    const urlPage = Math.max(1, Number(searchParams.get("page") || 1));

    setHomeTab(urlTab);
    if (urlCat && urlCat !== "all") {
      // Match against iconCategories (case-insensitive)
      const matched = iconCategories.find(
        (c) => c.id.toLowerCase() === urlCat.toLowerCase() || c.label.toLowerCase() === urlCat.toLowerCase()
      );
      setSelectedCategory(matched ? matched.id : urlCat);
    }
    setHomeFilters({ q: urlQ, city: urlCity, radius: urlRadius, cc: urlCc, offersOnly: urlOffers });
    setDiscovery((prev) => ({ ...prev, query: urlQ, location: urlCity }));
    setFacPage(urlPage);

    if (urlTab === "facilitators" || urlCity || urlQ || urlCc || (urlCat && urlCat !== "all")) {
      requestAnimationFrame(() => {
        document.getElementById("category-icon-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [searchParams, isLandingHero]);

  // Fetch initial facilitator count for the switcher pill
  useEffect(() => {
    if (!isLandingHero) return;
    let alive = true;
    fetch("/api/directory/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (alive && j && typeof j.total === "number" && j.total > 0) setFacTotal((prev) => prev ?? j.total);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isLandingHero]);

  // Lazy-load country facets when opening the filter modal if not loaded yet
  useEffect(() => {
    if (!filterModalOpen || countriesList.length > 0) return;
    let alive = true;
    fetch(`/api/directory/list?per=1&facets=1&lang=${isDe ? "de" : "en"}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (alive && j?.facets?.countries) setCountriesList(j.facets.countries);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [filterModalOpen, countriesList.length, isDe]);

  function syncHomeUrl(
    nextTab: "offers" | "facilitators",
    nextCat: string,
    nextF: HomeFilterState,
    nextPage: number
  ) {
    if (typeof window === "undefined" || !isLandingHero) return;
    const p = new URLSearchParams();
    if (nextTab === "facilitators") p.set("tab", "facilitators");
    if (nextCat && nextCat !== "all") p.set("cat", nextCat);
    if (nextF.q) p.set("q", nextF.q);
    if (nextF.city) {
      p.set("city", nextF.city);
      if (nextF.radius !== 25) p.set("radius", String(nextF.radius));
    }
    if (nextF.cc) p.set("cc", nextF.cc);
    if (nextF.offersOnly) p.set("offers", "1");
    if (nextTab === "facilitators" && nextPage > 1) p.set("page", String(nextPage));
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `/?${qs}` : "/");
  }

  // Listen for HeroDirectoryBadge clicks to switch directly to Facilitators tab in-place
  useEffect(() => {
    if (!isLandingHero) return;
    const onOpenFac = () => {
      setHomeTab("facilitators");
      setFacPage(1);
      syncHomeUrl("facilitators", selectedCategory, homeFilters, 1);
      requestAnimationFrame(() => {
        document.getElementById("category-icon-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    window.addEventListener("orive:open-facilitators", onOpenFac);
    return () => window.removeEventListener("orive:open-facilitators", onOpenFac);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLandingHero, selectedCategory, homeFilters]);

  const homeActiveFilterCount =
    (homeFilters.q ? 1 : 0) +
    (homeFilters.city ? 1 : 0) +
    (homeFilters.cc ? 1 : 0) +
    (homeTab === "facilitators" && homeFilters.offersOnly ? 1 : 0);

  function applyHomeFilters(next: HomeFilterState) {
    setHomeFilters(next);
    setDiscovery((prev) => ({ ...prev, query: next.q, location: next.city }));
    setFacPage(1);
    syncHomeUrl(homeTab, selectedCategory, next, 1);
  }

  function resetHomeFilters() {
    const cleared: HomeFilterState = { q: "", city: "", radius: 25, cc: "", offersOnly: false };
    setHomeFilters(cleared);
    setDiscovery(EMPTY_DISCOVERY);
    setSelectedCategory("all");
    setFacPage(1);
    syncHomeUrl(homeTab, "all", cleared, 1);
  }

  // landing page: further offers continue in the same card grid (Robert, 2026-11-10: no break, no extra heading)
  // Hero city chips (2026-11-23): only cities with real directory offers (counts from directory_search.city,
  // all spellings). `location` is the English name: it filters the event catalog (as before) and the offer feed
  // (server matches DE/EN/local spellings, e.g. Wien/Vienna, Zürich/Zurich, Lisboa/Lissabon).
  const activeCity = discovery.location || "";
  const offerFeed = useOfferFeed({
    enabled: showCatalog && ((isLandingHero && homeTab === "offers") || (!isLandingHero && !!activeCity)),
    de: isDe,
    categoryId: selectedCategory,
    city: activeCity,
  });
  const filteredOfferFeedTiles = useMemo(() => {
    const q = homeFilters.q.trim().toLowerCase();
    if (!q) return offerFeed.tiles;
    return offerFeed.tiles.filter((tile) => {
      const hay = `${tile.title} ${tile.categoryLabel} ${tile.offering.location || ""} ${tile.offering.facilitator_name || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [offerFeed.tiles, homeFilters.q]);
  const europeCities = HERO_CITIES.map((c) => ({ ...c, label: isDe ? c.de : c.en }));
  const activeCityLabel = HERO_CITIES.find((c) => c.location === activeCity)?.[isDe ? "de" : "en"] || activeCity;

  function applyCityFilter(location: string) {
    // tapping the active chip resets the city; the selected category stays (city + category combine)
    setDiscovery((prev) => ({ ...prev, location: prev.location === location ? "" : location }));
    document.getElementById("marketplace-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const feedEmpty = selectedCategory !== "all" || activeCity || homeFilters.q ? (
                  <div className="mx-auto max-w-lg px-2 py-10 text-center">
                    <p className="text-sm text-slate-600 dark:text-white/65">
                      {activeCity && selectedCategory !== "all"
                        ? (isDe
                          ? `In ${activeCityLabel} gibt es in dieser Kategorie gerade keine Angebote in der Übersicht.`
                          : `There are no offers in this category in ${activeCityLabel} in the feed right now.`)
                        : activeCity
                          ? (isDe ? `In ${activeCityLabel} sind gerade keine Angebote in der Übersicht.` : `There are no offers in ${activeCityLabel} in the feed right now.`)
                          : (isDe
                            ? "Zu diesen Filtern sind gerade keine Angebote in der Übersicht."
                            : "There are no offers matching these filters in the feed right now.")}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setHomeTab("facilitators");
                        setFacPage(1);
                        syncHomeUrl("facilitators", selectedCategory, homeFilters, 1);
                      }}
                      className="mt-4 inline-flex items-center justify-center rounded-full bg-[#00CDAC] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#02AAB0]"
                    >
                      {activeCity
                        ? (isDe ? `Passende Facilitators in ${activeCityLabel} ansehen` : `See matching facilitators in ${activeCityLabel}`)
                        : isDe
                          ? "Passende Facilitators ansehen"
                          : "See matching facilitators"}
                    </button>
                  </div>
                ) : undefined;

  return (
    <div className="w-full min-h-screen overflow-x-hidden bg-background text-left">
      {isLandingHero ? (
        /* ── Landing hero: SOFIA journey ── */
        <div className="relative overflow-hidden border-b border-slate-200/90 bg-gradient-to-b from-[#EBF7F5] via-[#F3FAF8] to-[#F8FAFC] px-4 pb-10 pt-10 transition-colors duration-300 dark:border-white/10 dark:from-[#02182E] dark:via-[#01223F] dark:to-[#011B33] sm:pb-8 sm:pt-8 lg:flex lg:min-h-[52vh] lg:flex-col lg:justify-center lg:pb-12 lg:pt-12">
          <ZenBackgroundAnimation />
          <HeroGenerationsBackdrop />
          <div className="relative z-10 mx-auto w-full max-w-[1600px]">
            <div className="relative mb-4 text-center sm:mb-5 lg:mb-7">
              <HeroDirectoryBadge />
              <h1 className="relative mb-2 text-3xl font-bold leading-[1.1] tracking-tighter text-slate-900 dark:text-white sm:text-4xl md:text-[2.75rem] lg:mb-3.5 lg:text-[3.5rem] xl:text-[4rem] 2xl:text-[4.5rem]">
                {isDe ? "Finde, was dir " : "Find what's "}
                <span className="bg-gradient-to-r from-[#00CDAC] to-[#02AAB0] bg-clip-text text-transparent">
                  {isDe ? "guttut." : "good for you."}
                </span>
              </h1>
              <p className="mx-auto max-w-xl px-2 text-[13px] font-normal leading-snug text-slate-500 dark:text-white/45 lg:hidden">
                {isDe
                  ? "Facilitators, Sessions und Retreats in Europa."
                  : "Facilitators, sessions and retreats in Europe."}
              </p>
              <p className="mx-auto hidden max-w-2xl px-4 text-sm font-normal leading-relaxed text-slate-500 dark:text-white/45 lg:block lg:text-base lg:leading-7">
                {isDe
                  ? "Facilitators, Sessions und Retreats für Breathwork, Yoga, Eisbaden, Sound Healing und mehr – in ganz Europa."
                  : "Facilitators, sessions and retreats for breathwork, yoga, ice bathing, sound healing and more – across Europe."}
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-[72rem] xl:max-w-[80rem]">
              <div className="relative mx-auto w-full max-w-3xl sm:min-h-[140px] md:min-h-[160px] lg:min-h-0 lg:max-w-[36rem] xl:max-w-[41rem] min-[1440px]:max-w-[44rem] 2xl:max-w-3xl">
                <AncestorLineage
                  side="left"
                  present="/hero-woman.webp"
                  elder="/hero-woman-elder.webp?v=5"
                  ancestor="/hero-woman-ancestor.webp?v=5"
                  presentAlt="Meditating woman with hands on heart"
                />
                <AncestorLineage
                  side="right"
                  present="/hero-man.webp"
                  elder="/hero-man-elder.webp?v=5"
                  ancestor="/hero-man-ancestor.webp?v=5"
                  presentAlt="Meditating man with hands on heart"
                />
                <div className="relative z-10">
                  <HeroConciergeChat />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Marketplace hero: Europe-wide discovery ── */
        <div className="relative overflow-hidden border-b border-slate-200/90 bg-[#F8FAFC] dark:border-white/10 dark:bg-[#011B33]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.32] dark:opacity-100"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 80% 60% at 70% 20%, rgba(0,205,172,0.14), transparent 55%), radial-gradient(ellipse 50% 40% at 15% 80%, rgba(2,170,176,0.1), transparent 50%)",
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 top-8 hidden h-[320px] w-[320px] rounded-full border border-[#00CDAC]/15 sm:block lg:h-[420px] lg:w-[420px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-8 top-20 hidden h-[240px] w-[240px] rounded-full border border-[#00CDAC]/10 sm:block lg:h-[320px] lg:w-[320px]"
          />

          <div className="relative z-10 mx-auto max-w-[1180px] px-5 pb-10 pt-24 sm:px-8 sm:pb-12 sm:pt-28">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#017F80] dark:text-[#00CDAC]">
              <Globe2 className="h-3.5 w-3.5" />
              {isDe ? "ORIVE Marktplatz · Europa" : "ORIVE Marketplace · Europe"}
            </p>
            <h1 className="mt-4 max-w-[18ch] text-3xl font-semibold tracking-[-0.035em] leading-[1.08] text-[#01223F] dark:text-white sm:text-4xl lg:text-[2.75rem]">
              {isDe ? (
                <>
                  Rituale, Sessions & Retreats{" "}
                  <span className="text-[#00CDAC]">quer durch Europa.</span>
                </>
              ) : (
                <>
                  Rituals, sessions & retreats{" "}
                  <span className="text-[#00CDAC]">across Europe.</span>
                </>
              )}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-white/55 sm:text-[15px]">
              {isDe
                ? "Finde Breathwork in Berlin, Yoga in Lissabon, Sound Baths in Amsterdam — und buche dort, wo ORIVE den Platz verkauft."
                : "Find breathwork in Berlin, yoga in Lisbon, sound baths in Amsterdam — and book where ORIVE takes the seat."}
            </p>

            <form
              className="mt-8 flex max-w-xl items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-2 shadow-sm dark:border-white/10 dark:bg-[#02182B]"
              onSubmit={(event) => {
                event.preventDefault();
                const value = searchQuery.trim();
                setDiscovery((prev) => ({ ...prev, query: value, location: "" }));
                document.getElementById("marketplace-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Search className="ml-1 h-4 w-4 shrink-0 text-slate-400 dark:text-white/35" />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={
                  isDe
                    ? "Stadt, Praxis oder Facilitator…"
                    : "City, practice or facilitator…"
                }
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/35"
              />
              <button
                type="submit"
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#01223F] px-4 text-xs font-semibold text-white transition hover:bg-[#017F80] dark:bg-[#00CDAC] dark:text-[#01223F] dark:hover:bg-[#02AAB0]"
              >
                {isDe ? "Suchen" : "Search"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {europeCities.map((city) => {
                const active = activeCity === city.location;
                return (
                  <button
                    key={city.location}
                    type="button"
                    aria-pressed={active}
                    aria-label={active ? (isDe ? `Filter ${city.label} entfernen` : `Remove filter ${city.label}`) : undefined}
                    onClick={() => applyCityFilter(city.location)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                      active
                        ? "border-[#00CDAC] bg-[#00CDAC]/15 text-[#007A68] shadow-sm dark:text-[#00CDAC]"
                        : "border-slate-200/80 bg-white/80 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-white/5 dark:text-white/60 dark:hover:text-white"
                    )}
                  >
                    <MapPin className="h-3 w-3 opacity-60" />
                    {city.label}
                    {active ? <X className="-mr-0.5 h-3 w-3" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {isLandingHero && showCatalog ? (
        <CategoryIconBar
          categories={iconCategories}
          selected={selectedCategory}
          isDe={isDe}
          activeTab={homeTab}
          facTotal={facTotal}
          activeFilterCount={homeActiveFilterCount}
          filterOpen={filterModalOpen}
          onOpenFilter={() => setFilterModalOpen((prev) => !prev)}
          onTabChange={(nextTab) => {
            setHomeTab(nextTab);
            setFacPage(1);
            syncHomeUrl(nextTab, selectedCategory, homeFilters, 1);
            requestAnimationFrame(() => {
              document.getElementById("category-icon-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }}
          onSelect={(id) => {
            setSelectedCategory(id);
            setFacPage(1);
            syncHomeUrl(homeTab, id, homeFilters, 1);
            requestAnimationFrame(() => {
              document.getElementById("category-icon-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }}
        />
      ) : null}

      {isLandingHero && showCatalog ? (
        <AirbnbFilterModal
          open={filterModalOpen}
          onClose={() => setFilterModalOpen(false)}
          value={homeFilters}
          onApply={applyHomeFilters}
          onReset={resetHomeFilters}
          countries={countriesList}
          isDe={isDe}
          tab={homeTab}
        />
      ) : null}

      {showCatalog ? (
        <div id="marketplace-results" className={cn("w-full px-4 sm:px-6 lg:px-10 xl:px-16 pb-12", isLandingHero ? "pt-4" : "pt-6")}>
          {isLandingHero && homeActiveFilterCount > 0 ? (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {homeFilters.q ? (
                <button
                  type="button"
                  onClick={() => applyHomeFilters({ ...homeFilters, q: "" })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3 py-1 text-xs font-medium text-[#017F80] dark:text-[#00CDAC]"
                >
                  <span>“{homeFilters.q}”</span>
                  <X className="h-3 w-3" />
                </button>
              ) : null}
              {homeFilters.city ? (
                <button
                  type="button"
                  onClick={() => applyHomeFilters({ ...homeFilters, city: "" })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3 py-1 text-xs font-medium text-[#017F80] dark:text-[#00CDAC]"
                >
                  <MapPin className="h-3 w-3" />
                  <span>{homeFilters.city}{homeTab === "facilitators" && homeFilters.radius ? ` (${homeFilters.radius} km)` : ""}</span>
                  <X className="h-3 w-3" />
                </button>
              ) : null}
              {homeFilters.cc ? (
                <button
                  type="button"
                  onClick={() => applyHomeFilters({ ...homeFilters, cc: "" })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3 py-1 text-xs font-medium text-[#017F80] dark:text-[#00CDAC]"
                >
                  <span>{homeFilters.cc}</span>
                  <X className="h-3 w-3" />
                </button>
              ) : null}
              {homeTab === "facilitators" && homeFilters.offersOnly ? (
                <button
                  type="button"
                  onClick={() => applyHomeFilters({ ...homeFilters, offersOnly: false })}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#00CDAC]/40 bg-[#00CDAC]/10 px-3 py-1 text-xs font-medium text-[#017F80] dark:text-[#00CDAC]"
                >
                  <span>{isDe ? "Mit Angeboten" : "With offers"}</span>
                  <X className="h-3 w-3" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={resetHomeFilters}
                className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-900 hover:underline dark:text-white/55 dark:hover:text-white"
              >
                {isDe ? "Alle zurücksetzen" : "Clear all"}
              </button>
            </div>
          ) : null}

          {!isLandingHero ? (
          <div className="flex items-center justify-between gap-2.5 mb-6 pb-4 border-b border-slate-200/80 dark:border-white/10">
            <button
              type="button"
              onClick={() => scrollCategories('left')}
              aria-label="Scroll left"
              className="hidden sm:flex w-7 h-7 rounded-full border border-slate-200 dark:border-white/10 items-center justify-center text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0 transition-all focus:outline-none"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div
              ref={categoryScrollRef}
              className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x py-1 flex-1 min-w-0"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {quickCategories.map(cat => {
                const Icon = cat.icon;
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "group flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 border shrink-0",
                      isActive
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-xs"
                        : "bg-white/90 hover:bg-white text-slate-600 hover:text-slate-900 border-slate-200/80 hover:border-slate-300 dark:bg-white/5 dark:text-white/60 dark:border-white/5 dark:hover:bg-white/10 dark:hover:text-white shadow-2xs"
                    )}
                  >
                    <Icon className={cn(
                      "w-3.5 h-3.5 transition-colors",
                      isActive ? "text-[#00CDAC] dark:text-[#008975]" : "text-slate-400 group-hover:text-slate-700 dark:text-white/40 dark:group-hover:text-white"
                    )} />
                    <span>{isDe ? cat.label : cat.labelEn}</span>
                  </button>
                );
              })}
              <Link
                href={`/categories/${selectedCategory === 'all' ? 'all' : selectedCategory}`}
                className="group flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 border bg-[#00CDAC]/10 hover:bg-[#00CDAC]/20 text-[#008975] dark:text-[#00CDAC] border-[#00CDAC]/30 shadow-2xs shrink-0"
              >
                <span>{isDe ? 'Alle ansehen' : 'See all'}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => scrollCategories('right')}
              aria-label="Scroll right"
              className="hidden sm:flex w-7 h-7 rounded-full border border-slate-200 dark:border-white/10 items-center justify-center text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 shrink-0 transition-all focus:outline-none"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          ) : null}

          {isLandingHero ? (
            homeTab === "facilitators" ? (
              <HomeFacilitatorsGrid
                selectedCategory={selectedCategory}
                filters={homeFilters}
                page={facPage}
                isDe={isDe}
                onTotalChange={(n) => setFacTotal(n)}
                onCountriesLoaded={(list) => setCountriesList(list)}
                onResetFilters={resetHomeFilters}
                onPageChange={(nextPage) => {
                  setFacPage(nextPage);
                  syncHomeUrl("facilitators", selectedCategory, homeFilters, nextPage);
                  requestAnimationFrame(() => {
                    document.getElementById("category-icon-bar")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  });
                }}
              />
            ) : (
              <div data-offer-feed aria-busy={offerFeed.status === "loading"}>
                <TetrisCatalog
                  groups={categorizedOfferings}
                  tail={filteredOfferFeedTiles}
                  onTailFail={offerFeed.onFail}
                  pending={!filteredOfferFeedTiles.length && !categorizedOfferings.length && offerFeed.status !== "end" && offerFeed.status !== "error"}
                  empty={feedEmpty}
                />
                <OfferFeedStatus feed={offerFeed} />
              </div>
            )
          ) : (
            <>
              {/* /marketplace: a city chip adds the directory offers of that city (offer feed), like on the homepage */}
              <div data-offer-feed aria-busy={activeCity ? offerFeed.status === "loading" : undefined}>
                <TetrisCatalog
                  groups={categorizedOfferings}
                  tail={activeCity ? offerFeed.tiles : undefined}
                  onTailFail={activeCity ? offerFeed.onFail : undefined}
                  pending={Boolean(activeCity) && !offerFeed.tiles.length && offerFeed.status !== "end" && offerFeed.status !== "error"}
                  empty={activeCity ? feedEmpty : undefined}
                />
                {activeCity ? <OfferFeedStatus feed={offerFeed} /> : null}
              </div>
              <div className="mx-auto w-full max-w-[1600px] px-4 pb-12 pt-6 sm:px-6 lg:px-10 xl:px-16">
              <CategoryFacilitators
                categoryId={selectedCategory}
                label={(() => { const c = quickCategories.find((x) => x.id === selectedCategory); return c ? (isDe ? c.label : c.labelEn) : undefined; })()}
                de={isDe}
                city={discovery.location || undefined}
              />
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function Profiles() {
  return (
    <Layout>
      <MarketplaceContent />
    </Layout>
  );
}