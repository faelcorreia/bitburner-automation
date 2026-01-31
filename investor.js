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
const HEADER = ["SYMBOL", "LONG #", "LONG $", "SHORT #", "SHORT $"];

class Investor {
    constructor(ns) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.BANNER = "\n" + Figlet.write(Investor.name.toUpperCase(), "ansishadow");
    }

    async start() {
        this.ns.atExit(() => {
            // Sell everything at exit
            let symbols = this.ns.stock.getSymbols();
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let position = this.ns.stock.getPosition(symbol);
                let shares = position[0];
                let soldPrice = this.ns.stock.sellStock(symbol, shares);
                if (soldPrice > 0) {
                    budget += soldPrice * shares;
                    this.ns.toast(symbol + " sold at exit", this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                }
            }
        })
        this.utils.killOthers();
        let budget = this.ns.getPlayer().money * BUDGET_PERCENTAGE;
        while (true) {
            let symbols = this.ns.stock.getSymbols();

            // Sells if stock price get lower than sell threshold
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let forecast = this.ns.stock.getForecast(symbol);
                let position = this.ns.stock.getPosition(symbol);
                let shares = position[0];
                if (shares > 0 && forecast < FORECAST_SELL_THRESHOLD) {
                    let soldPrice = this.ns.stock.sellStock(symbol, shares);
                    if (soldPrice > 0) {
                        budget += soldPrice * shares;
                        this.ns.toast(symbol + " sold; forecast less than sell threshold (" + this.ns.formatPercent(forecast) + " < " + this.ns.formatPercent(FORECAST_SELL_THRESHOLD), this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                    }
                }
            }

            // Buys if stock price get greater than buy threshold
            let bestSymbol = null;
            let bestForecast = 0;
            for (let i = 0; i < symbols.length; i++) {
                let symbol = symbols[i];
                let forecast = this.ns.stock.getForecast(symbol);
                if (!bestSymbol || forecast > bestForecast) {
                    bestSymbol = symbol;
                    bestForecast = forecast;
                }
            }
            if (bestForecast > FORECAST_BUY_THRESHOLD) {
                let costPerStock = this.ns.stock.getAskPrice(bestSymbol);
                let maxShares = Math.min(Math.floor(budget / costPerStock), this.ns.stock.getMaxShares(bestSymbol) - this.ns.stock.getPosition(bestSymbol)[0]);
                if (maxShares * costPerStock * BROKERAGE_RATE > BROKERAGE_PRICE) {
                    let boughtPrice = this.ns.stock.buyStock(bestSymbol, maxShares);
                    if (boughtPrice > 0) {
                        budget -= boughtPrice * maxShares;
                        this.ns.toast(bestSymbol + " bought; forecast greater than buy threshold (" + this.ns.formatPercent(bestForecast) + " < " + this.ns.formatPercent(FORECAST_SELL_THRESHOLD), this.ns.enums.ToastVariant.SUCCESS, TOAST_DURATION);
                    }
                }
            }

            // Wait for next tick
            await this.ns.sleep(TICK_TIME);
        }
    }

    printPositionTable() {
        let tableData = [HEADER];

        let symbols = this.ns.stock.getSymbols();

        // Sells if stock price get lower than sell threshold
        for (let i = 0; i < symbols.length; i++) {
            let symbol = symbols[i];
            let position = this.ns.stock.getPosition(symbol);
            let longShares = position[0];
            let longAverage = position[1];
            let shortShares = position[2];
            let shortAverage = position[3];
            if (longShares > 0 || shortShares > 0) {
                tableData.push([symbol, longShares, this.ns.formatNumber(longAverage), shortShares, this.ns.formatNumber(shortAverage)]);
            }
        }
        this.ns.tprint(tableData);
        let markdown = this.utils.generateMarkdownTable(tableData);
        this.ns.tprint("\n" + markdown);
    }

    printBanner() {
        this.ns.tprint(this.BANNER);
        this.ns.tprint("Using " + this.ns.formatRam(this.utils.getCurrentScriptRAMUsage()) + " of RAM");
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let investor = new Investor(ns);
    investor.printBanner();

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

    let cmd = ns.flags([
        ["start", false],
        ["position", false]
    ]);

    if (cmd.position) {
        investor.printPositionTable();
    }
    if (cmd.start) {
        await investor.start();
    }
}