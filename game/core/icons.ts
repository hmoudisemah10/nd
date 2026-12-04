"use client";

import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import type * as Phaser from "phaser";
import {
  Activity,
  AlertTriangle,
  ArrowUp,
  Atom,
  AudioWaveform,
  BatteryCharging,
  Bell,
  Biohazard,
  Bitcoin,
  Bomb,
  BookOpen,
  Bot,
  BotMessageSquare,
  Brain,
  Bug,
  Building2,
  Camera,
  Car,
  CarFront,
  Circle,
  Clock,
  Cloud,
  Coins,
  Compass,
  Cookie,
  Cross,
  Crosshair,
  Database,
  Dices,
  Disc,
  Dna,
  Droplets,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Folder,
  Fuel,
  Gamepad2,
  Glasses,
  Globe,
  Headphones,
  Heart,
  HeartPulse,
  Home,
  Hospital,
  Image as ImageIcon,
  ImageOff,
  KeyRound,
  Languages,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Mic,
  Microscope,
  MonitorX,
  Navigation,
  Network,
  Newspaper,
  Orbit,
  Pause,
  Phone,
  Pickaxe,
  Pill,
  Plane,
  PlaneTakeoff,
  Plus,
  Printer,
  Radar,
  Radio,
  Rocket,
  Satellite,
  Scale,
  ScanFace,
  Scissors,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Siren,
  Skull,
  Smartphone,
  Sparkle,
  Sparkles,
  Speaker,
  Square,
  SquarePlay,
  Stethoscope,
  Swords,
  Syringe,
  Tablet,
  Target,
  Terminal,
  TowerControl,
  Trash2,
  Triangle,
  Trophy,
  Tv,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  Watch,
  Waves,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const LUCIDE_ICON_REGISTRY = {
  Activity,
  AlertTriangle,
  ArrowUp,
  Atom,
  AudioWaveform,
  BatteryCharging,
  Bell,
  Biohazard,
  Bitcoin,
  Bomb,
  BookOpen,
  Bot,
  BotMessageSquare,
  Brain,
  Bug,
  Building2,
  Camera,
  Car,
  CarFront,
  Circle,
  Clock,
  Cloud,
  Coins,
  Compass,
  Cookie,
  Cross,
  Crosshair,
  Database,
  Dices,
  Disc,
  Dna,
  Droplets,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Folder,
  Fuel,
  Gamepad2,
  Glasses,
  Globe,
  Headphones,
  Heart,
  HeartPulse,
  Home,
  Hospital,
  Image: ImageIcon,
  ImageOff,
  KeyRound,
  Languages,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Mic,
  Microscope,
  MonitorX,
  Navigation,
  Network,
  Newspaper,
  Orbit,
  Pause,
  Phone,
  Pickaxe,
  Pill,
  Plane,
  PlaneTakeoff,
  Plus,
  Printer,
  Radar,
  Radio,
  Rocket,
  Satellite,
  Scale,
  ScanFace,
  Scissors,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Siren,
  Skull,
  Smartphone,
  Sparkle,
  Sparkles,
  Speaker,
  Square,
  SquarePlay,
  Stethoscope,
  Swords,
  Syringe,
  Tablet,
  Target,
  Terminal,
  TowerControl,
  Trash2,
  Triangle,
  Trophy,
  Tv,
  Video,
  Volume2,
  VolumeX,
  Wand2,
  Watch,
  Waves,
  Wifi,
  Zap,
} satisfies Record<string, LucideIcon>;

export type LucideIconName = keyof typeof LUCIDE_ICON_REGISTRY;

/**
 * Correspondance complète des 117 innovations (2006 -> 2027) + icônes UI/jeu
 * vers la bibliothèque lucide-react, sans modifier data/innovations.json.
 */
export const INNOVATION_LUCIDE_MAP: Record<string, LucideIconName> = {
  // 2006
  "2006-hpv": "Syringe",
  "2006-botnets": "Bot",
  "2006-twitter": "MessageSquare",
  "2006-wii": "Gamepad2",
  "2006-bluray": "Disc",

  // 2007
  "2007-smartphone": "Smartphone",
  "2007-espions": "Eye",
  "2007-kindle": "Tablet",
  "2007-storm": "Bug",
  "2007-streaming": "SquarePlay",

  // 2008
  "2008-cloud": "Cloud",
  "2008-vol-donnees": "KeyRound",
  "2008-android": "Bot",
  "2008-appstore": "ShoppingBag",
  "2008-chrome": "Globe",
  "2008-conficker": "Bug",

  // 2009
  "2009-impression3d": "Printer",
  "2009-objets-dangereux": "AlertTriangle",
  "2009-bitcoin": "Bitcoin",
  "2009-whatsapp": "MessageCircle",
  "2009-aurora": "Terminal",

  // 2010
  "2010-ips": "Dna",
  "2010-synthetique": "Biohazard",
  "2010-ipad": "Tablet",
  "2010-instagram": "Camera",
  "2010-stuxnet": "Crosshair",
  "2010-kinect": "Gamepad2",

  // 2011
  "2011-robots-chirurgicaux": "Activity",
  "2011-drones-attaques": "Plane",
  "2011-siri": "Mic",
  "2011-watson": "Brain",
  "2011-psn": "Lock",

  // 2012
  "2012-crispr": "Scissors",
  "2012-manipulations": "Biohazard",
  "2012-curiosity": "Compass",
  "2012-raspberry": "Terminal",
  "2012-deeplearning": "Network",
  "2012-flame": "Flame",

  // 2013
  "2013-montres": "Watch",
  "2013-surveillance": "Eye",
  "2013-snowden": "Folder",
  "2013-glass": "Glasses",
  "2013-arme3d": "AlertTriangle",

  // 2014
  "2014-ra": "Glasses",
  "2014-manipulation-images": "ImageOff",
  "2014-alexa": "Speaker",
  "2014-philae": "Rocket",
  "2014-heartbleed": "HeartPulse",

  // 2015
  "2015-voitures-electriques": "CarFront",
  "2015-hack-voiture": "ShieldAlert",
  "2015-falcon9": "Rocket",
  "2015-dieselgate": "Cloud",
  "2015-ondes-gravitationnelles": "Waves",

  // 2016
  "2016-vr-medicale": "Glasses",
  "2016-reconnaissance-faciale": "Camera",
  "2016-alphago": "Brain",
  "2016-pokemongo": "MapPin",
  "2016-mirai": "Bug",

  // 2017
  "2017-cart": "Shield",
  "2017-wannacry": "Skull",
  "2017-transformer": "Zap",
  "2017-faceid": "ScanFace",
  "2017-deepfakes": "Video",

  // 2018
  "2018-batteries": "BatteryCharging",
  "2018-lithium": "Pickaxe",
  "2018-rgpd": "Lock",
  "2018-cambridge-analytica": "Database",
  "2018-falcon-heavy": "Rocket",
  "2018-bebes-crispr": "Dna",

  // 2019
  "2019-5g": "Signal",
  "2019-iot-espion": "Headphones",
  "2019-trou-noir": "Eye",
  "2019-quantique": "Atom",
  "2019-fuites": "ShieldAlert",

  // 2020
  "2020-arnm": "Syringe",
  "2020-infodemie": "Newspaper",
  "2020-visio": "Video",
  "2020-solarwinds": "ShieldAlert",
  "2020-perseverance": "Compass",

  // 2021
  "2021-alphafold": "Dna",
  "2021-attaques-hopitaux": "Siren",
  "2021-jwst": "Orbit",
  "2021-ingenuity": "Navigation",
  "2021-nft": "Image",

  // 2022
  "2022-ia-generative": "Sparkles",
  "2022-fausses-infos": "FileText",
  "2022-images-ia": "Wand2",
  "2022-fusion": "Flame",
  "2022-dart": "Target",
  "2022-hopital-corbeil": "Hospital",

  // 2023
  "2023-crispr-drepanocytose": "Droplets",
  "2023-clonage-vocal": "Phone",
  "2023-gpt4": "Brain",
  "2023-vision-pro": "Glasses",
  "2023-fausses-images": "ImageOff",

  // 2024
  "2024-neuralink": "Brain",
  "2024-donnees-cerebrales": "Lock",
  "2024-starship": "TowerControl",
  "2024-video-ia": "Video",
  "2024-crowdstrike": "MonitorX",
  "2024-nobel-alphafold": "Trophy",

  // 2025
  "2025-robotique-medicale": "Stethoscope",
  "2025-robots-militaires": "Shield",
  "2025-deepseek": "AudioWaveform",
  "2025-majorana": "Atom",
  "2025-ai-act": "Scale",

  // 2026
  "2026-jumeaux-medicaux": "Heart",
  "2026-jumeaux-manipulation": "EyeOff",
  "2026-agents-ia": "Compass",
  "2026-lunettes-ia": "Glasses",
  "2026-dependance-ia": "BotMessageSquare",

  // 2027
  "2027-traducteur": "Languages",
  "2027-batteries-solides": "Zap",
  "2027-medecin-poche": "Stethoscope",
  "2027-taxis-volants": "PlaneTakeoff",
  "2027-avatars-usurpation": "ScanFace",
  "2027-panne-ia": "AlertTriangle",

  // UI & Gameplay icon keys
  "ui:syringe": "Syringe",
  "ui:hospital": "Hospital",
  "ui:virus": "Biohazard",
  "ui:cloud": "Cloud",
  "ui:bucket": "Droplets",
  "ui:brain": "Brain",
  "ui:wifi": "Wifi",
  "ui:signal": "Signal",
  "ui:bot": "Bot",
  "ui:zap": "Zap",
  "ui:cookie": "Cookie",
  "ui:bomb": "Bomb",
  "ui:pickaxe": "Pickaxe",
  "ui:mic": "Mic",
  "ui:pin": "MapPin",
  "ui:crosshair": "Crosshair",
  "ui:rocket": "Rocket",
  "ui:flame": "Flame",
  "ui:sparkles": "Sparkles",
  "ui:skull": "Skull",
  "ui:heart": "Heart",
  "ui:shield": "Shield",
  "ui:pause": "Pause",
  "ui:volume-on": "Volume2",
  "ui:volume-off": "VolumeX",
  "ui:home": "Home",
  "ui:clock": "Clock",
  "ui:trophy": "Trophy",
  "ui:trash": "Trash2",
  "ui:plus": "Plus",
  "ui:search": "Search",
  "ui:radar": "Radar",
  "ui:swords": "Swords",
  "ui:building": "Building2",
  "ui:coins": "Coins",
  "ui:car": "Car",
  "ui:fuel": "Fuel",
  "ui:radio": "Radio",
  "ui:satellite": "Satellite",
  "ui:microscope": "Microscope",
  "ui:pill": "Pill",
  "ui:bell": "Bell",
  "ui:dices": "Dices",
  "ui:triangle": "Triangle",
  "ui:circle": "Circle",
  "ui:square": "Square",
  "ui:arrow-up": "ArrowUp",
  "ui:shield-check": "ShieldCheck",
  "ui:sparkle": "Sparkle",
  "ui:tv": "Tv",
  "ui:book": "BookOpen",
  "ui:cross": "Cross",
};

export function getInnovationIconName(idOrIconKey: string): LucideIconName | null {
  if (idOrIconKey in INNOVATION_LUCIDE_MAP) {
    return INNOVATION_LUCIDE_MAP[idOrIconKey];
  }
  if (idOrIconKey in LUCIDE_ICON_REGISTRY) {
    return idOrIconKey as LucideIconName;
  }
  return null;
}

export function getLucideIconComponent(idOrIconKey: string): LucideIcon | null {
  const iconName = getInnovationIconName(idOrIconKey);
  if (!iconName) return null;
  return LUCIDE_ICON_REGISTRY[iconName] ?? null;
}

let sharedSvgContainer: HTMLDivElement | null = null;
let sharedSvgRoot: Root | null = null;
const svgMarkupCache = new Map<string, string>();
interface PendingTextureCallback {
  scene: Phaser.Scene;
  onReady: (textureKey: string) => void;
}

const textureListeners = new Map<string, PendingTextureCallback[]>();

function buildLucideSvgMarkup(
  idOrIconKey: string,
  size: number,
  color: string,
  strokeWidth: number,
  crispEdges: boolean
): string | null {
  if (typeof document === "undefined") return null;

  const iconName = getInnovationIconName(idOrIconKey) ?? "Sparkles";
  const cacheKey = `${iconName}|${size}|${color}|${strokeWidth}|${crispEdges ? 1 : 0}`;
  const cached = svgMarkupCache.get(cacheKey);
  if (cached) return cached;

  const IconComp = LUCIDE_ICON_REGISTRY[iconName];
  if (!IconComp) return null;

  if (!sharedSvgContainer) {
    sharedSvgContainer = document.createElement("div");
    sharedSvgRoot = createRoot(sharedSvgContainer);
  }

  flushSync(() => {
    sharedSvgRoot?.render(
      createElement(IconComp, {
        size,
        color,
        strokeWidth,
      })
    );
  });

  const svgEl = sharedSvgContainer.querySelector("svg");
  if (!svgEl) return null;

  svgEl.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svgEl.setAttribute("width", String(size));
  svgEl.setAttribute("height", String(size));
  if (crispEdges) {
    svgEl.setAttribute("shape-rendering", "crispEdges");
  }

  const markup = svgEl.outerHTML;
  svgMarkupCache.set(cacheKey, markup);
  return markup;
}

export interface PhaserLucideTextureOptions {
  color?: string;
  strokeWidth?: number;
  size?: number;
  crispEdges?: boolean;
}

/**
 * Convertit une icône Lucide React en texture Phaser (via SVG -> Canvas),
 * mise en cache sur scene.textures et réutilisable partout dans Phaser.
 */
export function renderLucideToPhaserTexture(
  scene: Phaser.Scene,
  idOrIconKey: string,
  options: PhaserLucideTextureOptions,
  onReady: (textureKey: string) => void
): void {
  const iconName = getInnovationIconName(idOrIconKey) ?? "Sparkles";
  const color = options.color ?? "#ffffff";
  const strokeWidth = options.strokeWidth ?? 2;
  const size = options.size ?? 32;
  const crispEdges = options.crispEdges ?? false;

  const sanitizedColor = color.replace(/[^a-zA-Z0-9]/g, "");
  const textureKey = `lucide_${iconName}_${sanitizedColor}_sw${String(strokeWidth).replace(".", "_")}_s${size}${crispEdges ? "_crisp" : ""}`;

  if (scene.textures.exists(textureKey)) {
    onReady(textureKey);
    return;
  }

  const existingQueue = textureListeners.get(textureKey);
  if (existingQueue) {
    existingQueue.push({ scene, onReady });
    return;
  }

  const svgMarkup = buildLucideSvgMarkup(idOrIconKey, size, color, strokeWidth, crispEdges);
  if (!svgMarkup || typeof Image === "undefined") return;

  textureListeners.set(textureKey, [{ scene, onReady }]);

  const img = new Image(size, size);
  img.onload = () => {
    const callbacks = textureListeners.get(textureKey) ?? [];
    textureListeners.delete(textureKey);

    for (const entry of callbacks) {
      const targetScene = entry.scene;
      try {
        if (!targetScene.sys || !targetScene.textures) continue;
        if (!targetScene.textures.exists(textureKey)) {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.imageSmoothingEnabled = !crispEdges;
            ctx.clearRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0, size, size);
            targetScene.textures.addCanvas(textureKey, canvas);
          }
        }
        if (targetScene.textures.exists(textureKey)) {
          entry.onReady(textureKey);
        }
      } catch {
        // Scene destroyed while image was decoding
      }
    }
  };
  img.onerror = () => {
    textureListeners.delete(textureKey);
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}
