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
// Interval to run visualization again
export const CORPORATION_NAME = "Rask Inc.";
// Corporation cost to create ($150b)
export const CORPORATION_COST = 150e9;
// First agriculture division name
export const AGRO_DIVISION_NAME = "Agro";
// First chemical division name
export const CHEM_DIVISION_NAME = "Rask Chem";
// First tobacco division name
export const TOBACCO_DIVISION_NAME = "Rask Smokes";
// Percentage when warehouse will be upgraded
export const WAREHOUSE_OCCUPATION = 0.9;
// Modes for employees management
export const CORPORATION_MODES = Object.freeze({
    RESEARCH: "research",
    PRODUCTION: "production"
});