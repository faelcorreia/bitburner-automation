/* -------------------------------------------------------------------------
 * HWGW SETTINGS
 * ------------------------------------------------------------------------- */
// Default port to sync batch finish
export const HWGW_SYNC_PORT = 1337;
// Default interval to use between phases
export const HWGW_INTERVAL = 200;
// HWGW modes based on actual security and money
export const HWGW_MODES = Object.freeze({
    SECURITY: "security",
    MONEY: "money",
    STABLE: "stable"
});
// HWGW phases used in HWGW batch strategy
export const HWGW_PHASES = Object.freeze({
    WEAKEN_HACK: "weakenHack",
    WEAKEN_GROW: "weakenGrow",
    HACK: "hack",
    GROW: "grow"
});
// Start hack fraction to use
export const HWGW_START_HACK_FRACTION = 0.90;
// Decrease step of hack fraction to fit network
export const HWGW_HACK_FRACTION_STEP = 0.01;
// HWGW phases order
export const HWGW_PHASES_ORDER = ["hack", "weakenHack", "grow", "weakenGrow"];
// Useless methods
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

export const SERVER_PURCHASE_SIZE = 32;