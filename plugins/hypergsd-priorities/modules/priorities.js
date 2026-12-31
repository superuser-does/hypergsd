/*\
title: $:/plugins/yan/hypergsd-priorities/modules/priorities.js
type: application/javascript
module-type: filteroperator
\*/
(function() {
"use strict";

// A removed or untagged member no longer carries its registration when refresh runs.
const knownMembers = new WeakMap();
const languages = "$:/language/hypergsd/Lists/Priorities/";
const colours = "$:/plugins/yan/hypergsd-priorities/ui/config/colours";

// Native options and plain group headings need text, not rendered wikitext.
function label(wiki, declaration, preference, fallback) {
	const text = (declaration || "").trim();
	const reference = /^\{\{(\$:\/language\/[^{}]+)\}\}$/.exec(text);
	const declared = reference ? wiki.getTiddlerText(reference[1], "").trim() : text;
	// Reading the edit target as its own default would rebuild the editor on each keystroke.
	const ownTarget = reference && reference[1] === preference;
	return {
		value: (wiki.tiddlerExists(preference) ? wiki.getTiddlerText(preference, "").trim() : declared) || fallback,
		initial: ownTarget ? fallback : declared || fallback
	};
}

function colour(value, fallback) {
	return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

// Every row needs the same choices. TiddlyWiki drops the global cache on any write.
function priorities(wiki) {
	return wiki.getGlobalCache("hypergsd-priorities", () => {
		const entries = new Map();
		if (!knownMembers.has(wiki)) knownMembers.set(wiki, new Set());
		const preferences = wiki.getTiddlerData(colours, {});
		for (const title of wiki.getTiddlersWithTag("$:/tags/hypergsd/Priorities")) {
			const member = wiki.getTiddler(title);
			const fields = member.fields;
			const key = fields["hgsd-priority-key"];
			if (member.isDraft() || !/^[A-Z]$/.test(key) || entries.has(key)) continue;
			knownMembers.get(wiki).add(title);
			const nameTitle = languages + "Name/" + key;
			const shortTitle = languages + "Short/" + key;
			const caption = label(wiki, fields.caption, nameTitle, key);
			const short = label(wiki, fields["hgsd-priority-short-name"], shortTitle, caption.value);
			const defaults = {
				caption: caption.initial,
				short: short.initial,
				fill: colour(fields["hgsd-priority-fill-colour"], "#d9d9d9"),
				ink: colour(fields["hgsd-priority-ink-colour"], "#5c5c5c"),
				line: colour(fields["hgsd-priority-line-colour"], "#5c5c5c")
			};
			entries.set(key, {
				defaults,
				caption: caption.value,
				short: short.value,
				fill: colour(preferences[key], defaults.fill),
				ink: colour(preferences[key + "-ink"], defaults.ink),
				line: colour(preferences[key + "-line"], defaults.line)
			});
		}
		const keys = Array.from(entries.keys()).sort();
		keys.forEach((key, index) => { entries.get(key).rank = String(keys.length - index); });
		return { keys, entries };
	});
}

exports["hgsd-priority-change"] = function(source, operator, options) {
	const known = knownMembers.get(options.wiki);
	const changes = [];
	source((tiddler, title) => {
		if (title.startsWith("$:/language/") || (known && known.has(title)) ||
			(tiddler && tiddler.fields["hgsd-priority-key"] && tiddler.hasTag("$:/tags/hypergsd/Priorities"))) changes.push(title);
	});
	return changes;
};

exports["hgsd-priorities"] = function(source, operator, options) {
	return priorities(options.wiki).keys.slice();
};

exports["hgsd-priority"] = function(source, operator, options) {
	const { entries } = priorities(options.wiki);
	const values = [];
	source((tiddler, key) => {
		const entry = entries.get(key);
		if (!entry) return;
		if (!operator.operand) values.push(key);
		else {
			const fields = operator.operands[1] === "default" ? entry.defaults : entry;
			if (typeof fields[operator.operand] === "string") values.push(fields[operator.operand]);
		}
	});
	return values;
};
})();
