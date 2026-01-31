/**
 * Bitburner Figlet
 * 
 * Copyright (c) 2010 Scott González
 * Dual licensed under the MIT (MIT-LICENSE.txt)
 * and GPL (GPL-LICENSE.txt) licenses.
 * 
 * Copyright (c) 2025 Rafael Correia
 * Dual licensed under the MIT (MIT-LICENSE.txt)
 * and GPL (GPL-LICENSE.txt) licenses.
 * 
 * http://github.com/scottgonzalez/figlet-js
 */

import { ANSI_SHADOW_FONT } from "vendor/fonts/ansishadow.js";

export class Figlet {
	static fonts = {};
	static defns = {
		ansishadow: ANSI_SHADOW_FONT
	}

	static loadFont(name) {
		let defn = Figlet.defns[name]
		return defn;
	}

	static parseFont(name) {
		if (name in Figlet.fonts) {
			return false;
		}

		let defn = Figlet.loadFont(name);
		return Figlet.__parseFont(name, defn);
	}

	static __parseFont(name, defn) {
		let lines = defn.split("\n"),
			header = lines[0].split(" "),
			hardblank = header[0].charAt(header[0].length - 1),
			height = +header[1],
			comments = +header[5];

		Figlet.fonts[name] = {
			defn: lines.slice(comments + 1),
			hardblank: hardblank,
			height: height,
			char: {}
		};
	}

	static parseChar(char, font) {
		let fontDefn = Figlet.fonts[font];
		if (char in fontDefn.char) {
			return fontDefn.char[char];
		}

		let height = fontDefn.height,
			start = (char - 32) * height,
			charDefn = [],
			i;
		for (i = 0; i < height; i++) {
			charDefn[i] = fontDefn.defn[start + i]
				.replace(/@/g, "")
				.replace(RegExp("\\" + fontDefn.hardblank, "g"), " ");
		}
		return fontDefn.char[char] = charDefn;
	}

	static write(str, font) {
		Figlet.parseFont(font);
		let chars = [],
			result = "";
		let len = str.length;
		for (let i = 0; i < len; i++) {
			chars[i] = Figlet.parseChar(str.charCodeAt(i), font);
		}
		let height = chars[0].length;
		for (let i = 0; i < height; i++) {
			for (let j = 0; j < len; j++) {
				result += chars[j][i];
			}
			result += "\n";
		}
		return result;
	}
}