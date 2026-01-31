// File: investor.js

import { Utils } from "lib/utils";
import { Figlet } from "vendor/figlet";

const BROKERAGE_RATE = 0.01;
const FORECAST_BUY_THRESHOLD = 0.6;
const FORECAST_SELL_THRESHOLD = 0.5;
const BUDGET_PERCENTAGE = 0.5;
const BROKERAGE_PRICE = 100000 * 2;
const TICK_TIME = 6000;
const TOAST_DURATION = 5000;
const BANNER = "\n" + Figlet.write("INVESTOR", "ansishadow");

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let utils = new Utils(ns);
    utils.killOthers();
    ns.tprint(BANNER);
    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    if (!ns.stock.hasWSEAccount()) {
        ns.tprint("You don't have a WSE Account");
        return;
    }
    if (!ns.stock.hasTIXAPIAccess()) {
        ns.tprint("You don't have TIX API access");
        return;
    }
    if (!ns.stock.has4SData()) {
        ns.tprint("You don't have 4S Data access");
        return;
    }
    if (!ns.stock.has4SDataTIXAPI()) {
        ns.tprint("You don't have 4S TIX API access");
        return;
    }
    let budget = ns.getPlayer().money * BUDGET_PERCENTAGE;
    ns.atExit(() => {
        // Sell everything at exit
        let symbols = ns.stock.getSymbols();
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let position = ns.stock.getPosition(symbol);
            let shares = position[0];
            let soldPrice = ns.stock.sellStock(symbol, shares);
            if (soldPrice > 0) {
                budget += soldPrice * shares;
                ns.toast(symbol + " sold at exit", ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
            }
        }
    })
    ns.tprint("Starting investment strategy");
    while (true) {
        let symbols = ns.stock.getSymbols();

        // Sells if stock price get lower than sell threshold
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let forecast = ns.stock.getForecast(symbol);
            let position = ns.stock.getPosition(symbol);
            let shares = position[0];
            if (shares > 0 && forecast < FORECAST_SELL_THRESHOLD) {
                let soldPrice = ns.stock.sellStock(symbol, shares);
                if (soldPrice > 0) {
                    budget += soldPrice * shares;
                    ns.toast(symbol + " sold; forecast less than sell threshold (" + ns.formatPercent(forecast) + " < " + ns.formatPercent(FORECAST_SELL_THRESHOLD), ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                }
            }
        }

        // Buys if stock price get greater than buy threshold
        let bestSymbol = null;
        let bestForecast = 0;
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let forecast = ns.stock.getForecast(symbol);
            if (!bestSymbol || forecast > bestForecast) {
                bestSymbol = symbol;
                bestForecast = forecast;
            }
        }
        if (bestForecast > FORECAST_BUY_THRESHOLD) {
            let costPerStock = ns.stock.getAskPrice(bestSymbol);
            let maxShares = Math.min(Math.floor(budget / costPerStock), ns.stock.getMaxShares(bestSymbol) - ns.stock.getPosition(bestSymbol)[0]);
            if (maxShares * costPerStock * BROKERAGE_RATE > BROKERAGE_PRICE) {
                let boughtPrice = ns.stock.buyStock(bestSymbol, maxShares);
                if (boughtPrice > 0) {
                    budget -= boughtPrice * maxShares;
                    ns.toast(bestSymbol + " bought; forecast greater than buy threshold (" + ns.formatPercent(bestForecast) + " < " + ns.formatPercent(FORECAST_SELL_THRESHOLD), ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                }
            }
        }

        // Wait for next tick
        await ns.sleep(TICK_TIME);
    }
}