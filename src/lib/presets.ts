import type { ExploreTemplate } from "@/types/chat";

export const WELCOME_SUGGESTIONS: Array<{
  title: string;
  prompt: string;
  mode: "auto" | "image" | "video";
  badge: string;
}> = [
  {
    title: "Cinematic Sci-Fi Poster",
    prompt:
      "Create a cinematic poster of a futuristic neon-lit coastal city with rain-slicked streets and towering holographic skyscrapers.",
    mode: "image",
    badge: "Image",
  },
  {
    title: "Motion Product Reel",
    prompt:
      "Generate a smooth slow-motion video of a matte black luxury espresso machine brewing golden crema in warm morning sunlight.",
    mode: "video",
    badge: "Video",
  },
  {
    title: "Editorial Studio Portrait",
    prompt:
      "Create a minimalist studio product photograph of a frosted cobalt-blue glass perfume bottle resting on wet volcanic basalt.",
    mode: "image",
    badge: "Studio",
  },
  {
    title: "Ambiguous Idea (Agent Clarifies)",
    prompt: "Create a bold launch visual for my new sneaker brand.",
    mode: "auto",
    badge: "Interactive",
  },
];

export const EXPLORE_TEMPLATES: ExploreTemplate[] = [
  {
    id: "cyber-poster",
    title: "Futuristic City Key Art",
    category: "Image",
    mode: "image",
    tag: "Poster Design",
    description:
      "Dramatic low-angle architectural key art with atmospheric fog and anamorphic lens flare.",
    prompt:
      "Create a cinematic theatrical movie poster of a futuristic vertical megacity bathed in amber sunset and cyan neon reflections, ultra-detailed editorial lighting.",
    gradient: "from-violet-600/30 via-fuchsia-500/15 to-cyan-500/20",
  },
  {
    id: "ocean-drone",
    title: "Aerial Cliffside FPV Video",
    category: "Video",
    mode: "video",
    tag: "Cinema Motion",
    description:
      "Sweeping coastal drone shot gliding over crashing waves at golden hour.",
    prompt:
      "Generate a cinematic aerial drone video gliding along dramatic Nordic sea cliffs at golden hour as waves crash into mist below.",
    gradient: "from-cyan-600/30 via-sky-500/15 to-indigo-500/20",
  },
  {
    id: "ceramic-studio",
    title: "Artisanal Product Tabletop",
    category: "Brand",
    mode: "image",
    tag: "E-Commerce",
    description:
      "Soft diffused daylight studio photography with clean shadow falloff.",
    prompt:
      "Generate an editorial studio product photo of a speckled stoneware ceramic mug on travertine marble beside dried eucalyptus, warm directional window light.",
    gradient: "from-amber-500/25 via-orange-500/15 to-rose-500/20",
  },
  {
    id: "botanical-macro",
    title: "Bioluminescent Forest Loop",
    category: "Video",
    mode: "video",
    tag: "Looping Reel",
    description:
      "Hypnotic macro motion of glowing nocturnal flora drifting in deep mist.",
    prompt:
      "Create a mesmerizing macro video of translucent bioluminescent mushrooms pulsing gently with soft violet light in a misty night forest.",
    gradient: "from-emerald-500/25 via-teal-500/15 to-violet-500/20",
  },
  {
    id: "style-transform",
    title: "Image-to-Image Style Remix",
    category: "Edit",
    mode: "image",
    tag: "Attach Reference",
    description:
      "Pair with an uploaded image to transform lighting, season, or artistic medium.",
    prompt:
      "Transform the attached reference image into a moody cinematic sunset scene with warm golden rim lighting and rich photorealistic textures.",
    gradient: "from-rose-500/25 via-purple-500/15 to-indigo-500/20",
  },
  {
    id: "campaign-story",
    title: "Creative Director Brief",
    category: "Brand",
    mode: "auto",
    tag: "Multi-Turn",
    description:
      "Start with a high-level goal and let CreatorAI clarify style, format, and pacing.",
    prompt:
      "I need a launch campaign visual for a sustainable minimalist watch brand.",
    gradient: "from-indigo-500/25 via-violet-500/15 to-emerald-500/20",
  },
];
