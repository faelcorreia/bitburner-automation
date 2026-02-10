import { Figlet } from "lib/vendor/figlet";
import { Utils } from "lib/utils";

/**
 * UI Utility class for terminal formatting and styling.
 */
export class UI {
    // ANSI Escape Codes
    static #modifiers = {
        reset: "\u001b[0m",
        bold: "1",
        italic: "3",
        underline: "4",
    };

    static #colors = {
        black: "30",
        red: "31",
        green: "32",
        yellow: "33",
        blue: "34",
        magenta: "35",
        cyan: "36",
        white: "37"
    };

    /**
     * Styles a text string with ANSI escape codes
     * @param {string} text - content to be styled
     * @param {Object} options - styling options.
     * @param {string} [options.color] - color name (e.g., 'green', 'brightRed')
     * @param {boolean} [options.bold] - apply bold style
     * @param {boolean} [options.italic] - apply italic style
     * @param {boolean} [options.underline] - apply underline style
     * @returns {string} formatted string
     */
    static styleText(text, options = {}) {
        let prefix = [];

        if (options.color && this.#colors[options.color]) {
            prefix.push(this.#colors[options.color]);
        }
        if (options.bold) prefix.push(this.#modifiers.bold);
        if (options.italic) prefix.push(this.#modifiers.italic);
        if (options.underline) prefix.push(this.#modifiers.underline);

        return `\u001b[${prefix.join(";")}m${text}${this.#modifiers.reset}`;
    }

    /**
     * Generate table visualization for 2D Array
     * @param {string[][]} tableData 
     * @returns {string}
     */
    static generateTableView(tableData) {
        if (!tableData || tableData.length === 0) return "";

        // Check if any cell has newlines
        const hasMultiLine = tableData.some(row => row.some(cell => String(cell).includes('\n')));

        if (!hasMultiLine) {
            // Use original logic for single-line tables
            for (let i = 0; i < tableData[0].length; i++) {
                tableData[0][i] = UI.styleText(tableData[0][i], { bold: true });
            }

            const ansiRegex = /\u001b\[[0-9;]*m/g;
            const getVisibleLength = (str) => String(str).replace(ansiRegex, "").length;
            const columnWidths = tableData[0].map((_, colIndex) => {
                return Math.max(...tableData.map(row => getVisibleLength(row[colIndex])));
            });
            const formatRow = (row) => {
                return "| " + row.map((cell, i) => {
                    const strCell = String(cell);
                    let padding = "";
                    if (strCell === "")
                        padding = "-".repeat(columnWidths[i]);
                    else
                        padding = " ".repeat(columnWidths[i] - getVisibleLength(strCell));
                    return strCell + padding;
                }).join(" | ") + " |";
            };
            const header = formatRow(tableData[0]);
            const separator = "| " + columnWidths.map(width => "-".repeat(width)).join(" | ") + " |";
            let newTableData = tableData.slice(1);
            for (let i = 0; i < newTableData.length; i++) {
                newTableData[i] = newTableData[i].slice(0, tableData[0].length);
            }
            const body = newTableData.map(formatRow).join("\n");
            return `${header}\n${separator}\n${body}`;
        }

        // Multi-line logic
        // Adjust rows to match the number of columns in the header
        let adjustedTableData = tableData.slice(0); // Copy to avoid modifying original
        for (let i = 0; i < adjustedTableData.length; i++) {
            adjustedTableData[i] = adjustedTableData[i].slice(0, tableData[0].length);
        }

        // Split cells into lines
        const splitTable = adjustedTableData.map(row => row.map(cell => String(cell).split('\n')));

        // Find max lines per row
        const maxLinesPerRow = splitTable.map(row => Math.max(...row.map(lines => lines.length)));

        // Style header
        for (let i = 0; i < splitTable[0].length; i++) {
            splitTable[0][i] = splitTable[0][i].map(line => UI.styleText(line, { bold: true }));
        }

        // Calculate column widths per line level
        const columnWidths = [];
        for (let col = 0; col < splitTable[0].length; col++) {
            const maxWidth = Math.max(...splitTable.map(row =>
                Math.max(...row[col].map(line => line.replace(/\u001b\[[0-9;]*m/g, "").length))
            ));
            columnWidths.push(maxWidth);
        }

        // Generate rows
        const result = [];
        for (let rowIndex = 0; rowIndex < splitTable.length; rowIndex++) {
            const row = splitTable[rowIndex];
            const maxLines = maxLinesPerRow[rowIndex];
            for (let lineIndex = 0; lineIndex < maxLines; lineIndex++) {
                const formattedRow = "| " + row.map((cellLines, colIndex) => {
                    const line = cellLines[lineIndex] || "";
                    const visibleLine = line.replace(/\u001b\[[0-9;]*m/g, "");
                    const padding = " ".repeat(columnWidths[colIndex] - visibleLine.length);
                    return line + padding;
                }).join(" | ") + " |";
                result.push(formattedRow);
            }
            // Add separator after header
            if (rowIndex === 0) {
                const separator = "| " + columnWidths.map(width => "-".repeat(width)).join(" | ") + " |";
                result.push(separator);
            }
        }

        return result.join("\n");
    }

    /**
     * Generate banner text using Figlet
     * @param {NS} ns 
     * @param {string} text 
     * @returns {string}
     */
    static generateBanner(ns, text) {
        let banner = "\n" + Figlet.write(text, "ansishadow");
        banner += "Using " + ns.formatRam(Utils.getCurrentScriptRAMUsage(ns)) + " of RAM";
        return banner;
    }
}