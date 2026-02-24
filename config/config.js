/* -------------------------------------------------------------------------
 * HWGW SETTINGS
 * ------------------------------------------------------------------------- */
// Port to sync batch finish
export const HWGW_SYNC_PORT = 1337;
// Interval to use between phases
export const HWGW_INTERVAL = 200;
// Modes based on actual security and money
export const HWGW_MODES = Object.freeze({
    SECURITY: "security",
    MONEY: "money",
    STABLE: "stable"
});
// Phases used in HWGW batch strategy
export const HWGW_PHASES = Object.freeze({
    WEAKEN_HACK: "weakenHack",
    WEAKEN_GROW: "weakenGrow",
    HACK: "hack",
    GROW: "grow"
});
// Maximum hack fraction to use
export const HWGW_MAX_HACK_FRACTION = 0.90;
// Phases order
export const HWGW_PHASES_ORDER = ["hack", "weakenHack", "grow", "weakenGrow"];
// Useless methods on log
export const HWGW_LOG_DISABLED_METHODS = [
    "exec",
    "scan",
    "sleep",
    "getServerMaxRam",
    "getServerUsedRam",
    "getServerMaxMoney",
    "getServerMoneyAvailable",
    "getServerSecurityLevel",
    "getServerMinSecurityLevel",
    "getServerRequiredHackingLevel",
    "getHackingLevel"
];

/* -------------------------------------------------------------------------
 * SERVER MANAGEMENT
 * ------------------------------------------------------------------------- */
// Server purchased size
export const SERVER_PURCHASE_SIZE = 2;

/* -------------------------------------------------------------------------
 * SPENDER
 * ------------------------------------------------------------------------- */
// Budget destined for Spender
export const SPENDER_BUDGET_PERCENTAGE = 1;

/* -------------------------------------------------------------------------
 * BACKGROUND TASKS
 * ------------------------------------------------------------------------- */
// Interval to run task again
export const TASK_INTERVAL = 60 * 1000;

/* -------------------------------------------------------------------------
 * VISUALIZATION
 * ------------------------------------------------------------------------- */
// Interval to run visualization again
export const VISUALIZATION_INTERVAL = 1 * 1000;

/* -------------------------------------------------------------------------
 * SERVER
 * ------------------------------------------------------------------------- */
// Reserved RAM on home server
export const MIN_RESERVED_HOME_RAM = 128;

/* -------------------------------------------------------------------------
 * CORPORATION
 * ------------------------------------------------------------------------- */
// Corporation name
export const CORPORATION_NAME = "Rask Inc.";
// Corporation cost to create ($150b)
export const CORPORATION_COST = 150e9;
// Random division and product names
export const CORPORATION_NAMES = {
    "Water Utilities": {
        divisionNames: ["Aquos", "H2O Prime", "HydroGen", "PureFlow", "Aqua Logic"]
    },
    "Restaurant": {
        divisionNames: ["The Silver Fork", "Neon Bistro", "Gourmet Hub", "Cyber Eats", "Zen Garden"],
        productNames: ["Tasting Menu", "Executive Lunch", "Chef's Special", "Midnight Ramen", "Fusion Platter"]
    },
    "Spring Water": {
        divisionNames: ["Mountain Spring", "ClearSpring", "Mineral Mist", "AquaVita", "Nature Drop"]
    },
    "Agriculture": {
        divisionNames: ["Happy Farm", "Green Life", "BioHarvest", "Terra Fertile", "AgroCore"]
    },
    "Fishing": {
        divisionNames: ["Open Sea", "DeepSea Catch", "Net Gains", "Oceanic Foods", "Poseidon Harvest"]
    },
    "Mining": {
        divisionNames: ["Deep Drill", "Rock Solid", "Iron Vein", "Terra挖", "Core Extract"]
    },
    "Refinery": {
        divisionNames: ["Pure Metal", "Steel Works", "Alloy Prime", "Fusion Refine", "Pure Ore"]
    },
    "Chemical": {
        divisionNames: ["ChemCorp", "Molecular Solutions", "Element X", "Synth Lab", "Reactant Labs"]
    },
    "Tobacco": {
        divisionNames: ["Cloud Nine", "Smoke Signal", "Old Habit", "Leaf & Co", "Vapor Trail"],
        productNames: ["Classic Gold", "Menthol Fresh", "Ultra Slim", "Reserve Cut", "Nebula Puff"]
    },
    "Pharmaceutical": {
        divisionNames: ["BioCure", "MediTech", "LifeGen", "Panacea Labs", "Health Nexus"],
        productNames: ["Cure-All", "Nano-Heal", "Vitality Plus", "Sleep-Tight", "Immuno Booster"]
    },
    "Computer Hardware": {
        divisionNames: ["Binary Systems", "Quantum Logic", "Silicon Valley", "Circuitry", "MicroCore"],
        productNames: ["Titan Desktop", "Nova Laptop", "Neural Chip", "Server Pro", "Edge Tablet"]
    },
    "Robotics": {
        divisionNames: ["Automata", "Iron Hand", "Mecha Tech", "Droid Works", "Cyberdyne"],
        productNames: ["Helper Bot", "Guard Unit", "Industrial Arm", "Civic Android", "Micro Drone"]
    },
    "Software": {
        divisionNames: ["SoftCore", "Logic Gate", "Code Masters", "Kernel Dev", "Byte Forge"],
        productNames: ["OS Omega", "Firewall X", "Database Pro", "Game Engine", "App Flux"]
    },
    "Healthcare": {
        divisionNames: ["City Health", "MedCare", "Wellness Center", "Mercy Hospital", "Safe Guard"],
        productNames: ["Full Checkup", "Remote Monitor", "Genetic Scan", "Home Care Kit", "Bio Sensor"]
    },
    "Real Estate": {
        divisionNames: ["Prime Realty", "Skyline Props", "Urban Living", "Estate Master", "Horizon Homes"],
        productNames: ["Luxury Condo", "Office Tower", "Smart Home", "Industrial Park", "Eco Villa"]
    }
};