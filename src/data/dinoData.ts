export type Diet = "carnivore" | "herbivore" | "omnivore";
export type SizeClass = "small" | "medium" | "large" | "massive";
export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface DinoInfo {
  species: string;
  diet: Diet;
  size: SizeClass;
  difficulty: Difficulty;
  available?: boolean;
  description: string;
  playstyle: string;
  traits: string[];
  strengthsWeaknesses: { strengths: string[]; weaknesses: string[] };
}

export const DINO_DATA: DinoInfo[] = [
  {
    species: "Allosaurus",
    diet: "carnivore",
    size: "large",
    difficulty: "intermediate",
    description: "A powerful mid-tier predator of the Jurassic. Built for ambush and sustained combat, the Allosaurus sits comfortably between small scouts and apex giants.",
    playstyle: "Pack or solo hunter. Excels at picking off isolated prey and medium herbivores. Versatile enough to compete against similar-sized carnivores.",
    traits: ["High bleed damage", "Solid stamina", "Pack synergy"],
    strengthsWeaknesses: {
      strengths: ["Strong bite damage", "Good stamina pool", "Works in packs"],
      weaknesses: ["Outclassed by apex carnivores", "Slower than raptors"],
    },
  },
  {
    species: "Beipiaosaurus",
    diet: "omnivore",
    size: "small",
    difficulty: "beginner",
    description: "A feathered therizinosaur with a surprising punch for its size. Often underestimated, it can hold its own against small predators.",
    playstyle: "Forager and opportunist. Uses its claws to deter small attackers while scavenging or browsing vegetation.",
    traits: ["Feathered display", "Claw attacks", "Resistant to small predators"],
    strengthsWeaknesses: {
      strengths: ["Low food cost", "Can fight back against small carnivores", "Beginner-friendly"],
      weaknesses: ["Slow growth", "Outmatched by large carnivores", "Limited combat options"],
    },
  },
  {
    species: "Carnotaurus",
    diet: "carnivore",
    size: "large",
    difficulty: "intermediate",
    description: "The sprint predator of The Isle. Built purely for speed, it overtakes nearly any prey in open terrain and delivers punishing hit-and-run attacks.",
    playstyle: "Open-field ambush. Chase down fleeing prey with unmatched sprint speed, deal damage quickly, and disengage before taking too much punishment.",
    traits: ["Fastest large carnivore", "Hit-and-run specialist", "Terrain awareness"],
    strengthsWeaknesses: {
      strengths: ["Exceptional sprint speed", "Strong in open areas", "Great finisher"],
      weaknesses: ["Fragile for its size", "Poor in tight terrain", "Low health pool"],
    },
  },
  {
    species: "Ceratosaurus",
    diet: "carnivore",
    size: "medium",
    difficulty: "beginner",
    description: "A versatile mid-tier hunter with a distinctive nasal horn. One of the most beginner-friendly carnivores, offering a balanced entry into predator gameplay.",
    playstyle: "Opportunistic hunter. Target young or isolated prey. Works solo or in small packs. A great stepping stone to larger carnivores.",
    traits: ["Balanced stats", "Bleed inducer", "Good for new players"],
    strengthsWeaknesses: {
      strengths: ["Easy to learn", "Decent bleed damage", "Available early"],
      weaknesses: ["Nothing exceptional", "Easily overwhelmed by large predators"],
    },
  },
  {
    species: "Deinosuchus",
    diet: "carnivore",
    size: "massive",
    difficulty: "advanced",
    description: "An ancient giant crocodilian that dominates rivers and swamps. One of the most feared ambush predators when near water, capable of dragging apex dinosaurs to their death.",
    playstyle: "Water-based ambush predator. Lurk at the shore, strike with a death roll, and drag prey underwater. Avoid prolonged land engagements.",
    traits: ["Death roll mechanic", "Water dominance", "Apex ambush"],
    strengthsWeaknesses: {
      strengths: ["Devastating in water", "Exceptional health", "Hard to see when submerged"],
      weaknesses: ["Slow on land", "Vulnerable when away from water", "Poor stamina on land"],
    },
  },
  {
    species: "Diabloceratops",
    diet: "herbivore",
    size: "large",
    difficulty: "intermediate",
    description: "A ceratopsian with elaborate horns designed for both display and combat. A reliable tankier herbivore that can gore attackers who get too close.",
    playstyle: "Defensive brawler. Use your horns to punish carnivores that try to engage in open terrain. Good in small herds.",
    traits: ["Gore attack", "High defense", "Herd bonus"],
    strengthsWeaknesses: {
      strengths: ["Strong against medium carnivores", "Good armor", "Herding benefits"],
      weaknesses: ["Slow", "Struggle against pack carnivores", "Large target"],
    },
  },
  {
    species: "Dilophosaurus",
    diet: "carnivore",
    size: "medium",
    difficulty: "beginner",
    description: "An agile, lightweight predator famous for its twin crests. Fast enough to harass much larger prey and escape when threatened.",
    playstyle: "Skirmisher and pack hunter. Apply pressure, inflict bleed, and disengage. In packs, capable of taking down prey several times your size.",
    traits: ["High speed", "Bleed stacking", "Pack tactics"],
    strengthsWeaknesses: {
      strengths: ["Very fast", "Excellent in packs", "Beginner-friendly"],
      weaknesses: ["Low individual damage", "Dies quickly in direct fights", "Needs pack support"],
    },
  },
  {
    species: "Dryosaurus",
    diet: "herbivore",
    size: "small",
    difficulty: "beginner",
    description: "A nimble bipedal herbivore with one of the best escape tools in the game — pure speed. Relies on outrunning threats rather than fighting them.",
    playstyle: "Evasion-based survival. Sprint away from every threat. Graze in open areas with clear sightlines. Trust your speed over your combat ability.",
    traits: ["High sprint speed", "Small profile", "Alert to predators"],
    strengthsWeaknesses: {
      strengths: ["Excellent escape capability", "Small hitbox", "Easy to learn"],
      weaknesses: ["No real combat ability", "Vulnerable to ambushes", "Must always be alert"],
    },
  },
  {
    species: "Gallimimus",
    diet: "omnivore",
    size: "medium",
    difficulty: "beginner",
    description: "The iconic speedster of The Isle. With slender legs built for pure velocity, the Galli is the fastest land dinosaur available to most players.",
    playstyle: "Escape artist and scout. Explore freely knowing you can outrun almost anything. Avoid fights entirely — your survival is your speed.",
    traits: ["Fastest land dino", "Wide field of view", "Scavenging capability"],
    strengthsWeaknesses: {
      strengths: ["Exceptional speed", "Can escape most predators", "Good awareness"],
      weaknesses: ["Zero combat ability", "Fragile", "Cannot fight back effectively"],
    },
  },
  {
    species: "Giganotosaurus",
    diet: "carnivore",
    size: "massive",
    difficulty: "advanced",
    available: false,
    description: "The undisputed apex land predator of The Isle. Massive, powerful, and commanding — a fully-grown Giganotosaurus controls its territory absolutely.",
    playstyle: "Apex dominance. Control large territories, challenge other apex predators, and hunt anything that moves. High-risk, high-reward growth journey.",
    traits: ["Apex land predator", "Massive health pool", "Territory control"],
    strengthsWeaknesses: {
      strengths: ["Highest damage output", "Massive health", "Commands respect"],
      weaknesses: ["Very long growth time", "High food requirements", "Targeted by other players"],
    },
  },
  {
    species: "Herrerasaurus",
    diet: "carnivore",
    size: "medium",
    difficulty: "intermediate",
    description: "One of the earliest true predators in the fossil record. A fast, aggressive mid-tier carnivore with a strong grip bite and relentless attack style.",
    playstyle: "Aggressive opportunist. Highly mobile with good bite force. Can solo hunt small herbivores and skirmish effectively against similar-sized threats.",
    traits: ["Grip bite", "High aggression stat", "Fast movement"],
    strengthsWeaknesses: {
      strengths: ["Strong for its size", "Very mobile", "Good lone predator"],
      weaknesses: ["Not as powerful as larger carnivores", "Limited team synergy"],
    },
  },
  {
    species: "Hypsilophodon",
    diet: "herbivore",
    size: "small",
    difficulty: "beginner",
    description: "The absolute fastest dinosaur in the game. A tiny bipedal herbivore that survives purely through impossible-to-catch speed and its miniscule profile.",
    playstyle: "Pure speed survival. You cannot fight anything. Your goal is to sprint at full speed and never stop moving when threatened.",
    traits: ["#1 top speed in game", "Tiny target", "Expert-level escape"],
    strengthsWeaknesses: {
      strengths: ["Literally uncatchable by most predators", "Tiny hitbox", "Minimal food needs"],
      weaknesses: ["No combat whatsoever", "Very low health", "Can drown easily"],
    },
  },
  {
    species: "Maiasaura",
    diet: "herbivore",
    size: "large",
    difficulty: "beginner",
    description: "A caring, herd-oriented hadrosaur. Maiasaura is at its strongest in groups, offering safety in numbers and a good balance of size and mobility.",
    playstyle: "Herd gameplay. Travel together, watch each other's backs, and use your numbers to deter predators. Solid choice for social players.",
    traits: ["Herd bonus", "Call alerting ability", "Balanced stats"],
    strengthsWeaknesses: {
      strengths: ["Extremely effective in herds", "Good balance", "Beginner-friendly"],
      weaknesses: ["Mediocre when alone", "Cannot fight apex predators"],
    },
  },
  {
    species: "Omniraptor",
    diet: "carnivore",
    size: "small",
    difficulty: "intermediate",
    description: "A sleek, fast raptor-like predator built for agility and pack coordination. Can communicate complex behaviors and execute coordinated hunts.",
    playstyle: "Pack coordinator. Signal your packmates, set up flanking maneuvers, and overwhelm prey through superior tactics. Terrible alone.",
    traits: ["Pack signaling", "High agility", "Call coordination"],
    strengthsWeaknesses: {
      strengths: ["Deadly in packs", "Very mobile", "Good communication tools"],
      weaknesses: ["Weak alone", "Dependent on team coordination"],
    },
  },
  {
    species: "Pachycephalosaurus",
    diet: "herbivore",
    size: "medium",
    difficulty: "intermediate",
    description: "The headbutt specialist of The Isle. Its dome head is built for stunning rivals and predators alike — a surprisingly effective defensive tool.",
    playstyle: "Counter-attacker. Let predators close in, then stun them with a headbutt charge. Effective at punishing overconfident attackers.",
    traits: ["Headbutt stun", "High bone density", "Surprising combatant"],
    strengthsWeaknesses: {
      strengths: ["Can stun predators", "Deceptively tough", "Good at dueling"],
      weaknesses: ["Slow", "Limited against pack attacks", "Requires good timing"],
    },
  },
  {
    species: "Pteranodon",
    diet: "carnivore",
    size: "medium",
    difficulty: "advanced",
    description: "The dominant flying predator of The Isle. Masters of the sky who dive-bomb prey, steal kills, and scout vast areas from the safety of altitude.",
    playstyle: "Aerial ambush and scouting. Swoop down on small prey or fish, steal kills from distracted predators, and always return to the safety of the sky.",
    traits: ["True flight", "Aerial dive attack", "Unlimited scouting range"],
    strengthsWeaknesses: {
      strengths: ["Unmatched mobility", "Can escape anything", "Perfect scouter"],
      weaknesses: ["Fragile on the ground", "Limited damage", "Requires skill to play"],
    },
  },
  {
    species: "Spinosaurus",
    diet: "carnivore",
    size: "massive",
    difficulty: "advanced",
    available: false,
    description: "A semi-aquatic apex predator that dominates both water and land. The Spinosaurus leverages rivers and lakes as hunting grounds, combining massive size with aquatic superiority.",
    playstyle: "Hybrid ambush predator. Control river access points, strike from water like Deinosuchus, then retreat to the depths. On land, contest territory with other apex predators.",
    traits: ["Semi-aquatic", "Apex land and water", "Massive size"],
    strengthsWeaknesses: {
      strengths: ["Dominates near water", "Massive health", "Versatile hunting environments"],
      weaknesses: ["Long growth", "Competes with Giga and Rex on land", "Needs water nearby"],
    },
  },
  {
    species: "Stegosaurus",
    diet: "herbivore",
    size: "large",
    difficulty: "intermediate",
    description: "The iconic plated herbivore with a devastating thagomizer tail. Slow-moving but capable of killing or crippling predators that get too close.",
    playstyle: "Defensive stalwart. Face threats head-on, use your tail to punish attackers, and never run — your speed is terrible but your defense is excellent.",
    traits: ["Thagomizer tail spike", "High armor", "Defensive specialist"],
    strengthsWeaknesses: {
      strengths: ["Devastating tail attack", "High armor rating", "Can kill reckless carnivores"],
      weaknesses: ["Extremely slow", "Can be kited", "Weak to pack harassment"],
    },
  },
  {
    species: "Tenontosaurus",
    diet: "herbivore",
    size: "large",
    difficulty: "beginner",
    description: "A large ornithopod that serves as solid all-around prey or a capable defensive herbivore. Its size grants it natural protection from small and medium predators.",
    playstyle: "Endurance survivor. Outlast your attackers through sheer health and size. Stick with other Tenonto for herd safety and avoid apex predators.",
    traits: ["High health pool", "Herd safety", "Good stamina"],
    strengthsWeaknesses: {
      strengths: ["Lots of health", "Effective in herds", "Beginner-friendly"],
      weaknesses: ["Mediocre speed", "No powerful attacks", "Large target"],
    },
  },
  {
    species: "Triceratops",
    diet: "herbivore",
    size: "massive",
    difficulty: "intermediate",
    description: "The apex herbivore. A fully-grown Triceratops is arguably the safest dinosaur in the game — capable of killing any carnivore, even apex predators.",
    playstyle: "Aggressive tank. Charge at threats, gore predators, and establish dominance over large territories. Can fight anything when fully grown.",
    traits: ["Apex herbivore", "Gore charge", "Massive health and armor"],
    strengthsWeaknesses: {
      strengths: ["Can fight and win against any predator", "Exceptional health", "Powerful charge"],
      weaknesses: ["Slow", "Long growth time", "Vulnerable when young"],
    },
  },
  {
    species: "Troodon",
    diet: "carnivore",
    size: "small",
    difficulty: "advanced",
    description: "The most intelligent dinosaur in The Isle. Troodon hunts in coordinated packs using venom, and can take down dinosaurs many times its size through sheer tactical superiority.",
    playstyle: "Venomous pack ambush. Apply venom to slow and weaken prey, then coordinate with your pack to finish the kill. Extremely high skill ceiling.",
    traits: ["Venom ability", "Night vision", "Pack coordination"],
    strengthsWeaknesses: {
      strengths: ["Venom is devastating", "Can kill massive prey in packs", "Night hunting"],
      weaknesses: ["Individually weak", "Requires pack coordination", "High skill requirement"],
    },
  },
  {
    species: "Tyrannosaurus",
    diet: "carnivore",
    size: "massive",
    difficulty: "advanced",
    description: "The king of carnivores. Tyrannosaurus Rex is the iconic apex predator combining raw power, bone-crushing bite force, and an intimidating presence that commands the food chain.",
    playstyle: "Apex authority. Hunt anything, challenge everything. Your bite can crush through bone, your health pool is immense, and your name alone clears territory.",
    traits: ["Bone-crushing bite", "Apex intimidation", "Maximum health"],
    strengthsWeaknesses: {
      strengths: ["Highest bite damage in game", "Massive health", "True apex predator"],
      weaknesses: ["Slow turn speed", "Long growth", "Top target for player aggression"],
    },
  },
];

export const DIET_COLOR: Record<Diet, string> = {
  carnivore: "#f43f5e",
  herbivore: "#4ade80",
  omnivore:  "#fb923c",
};

export const SIZE_ORDER: Record<SizeClass, number> = {
  small: 1, medium: 2, large: 3, massive: 4,
};

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  beginner:     "#4ade80",
  intermediate: "#fb923c",
  advanced:     "#f43f5e",
};
