// File: invest.js

/** @param {NS} ns */
export async function main(ns) {
    if (!ns.stock.hasWSEAccount()) {
        ns.tprint("You don't have a WSE Account")
        return;
    }
    if (!ns.stock.hasTIXAPIAccess()) {
        ns.tprint("You don't have TIX API access")
        return;
    }
    if (!ns.stock.has4SData()) {
        ns.tprint("You don't have 4S Data access")
    }
    if (!ns.stock.has4SDataTIXAPI()) {
        ns.tprint("You don't have 4S TIX API access")
    }
    ns.tprint("Starting investment strategy");
    let symbols = ns.stock.getSymbols();
    for (let i = 0; i < symbols.length; i++) {
        let forecast = ns.stock.getForecast(symbols[i]);
        ns.tprint(symbols[i] + " - " + forecast);
    }
}