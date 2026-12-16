/*\
title: $:/plugins/yan/hypergsd/modules/organisation-options.js
type: application/javascript
module-type: filteroperator
\*/
(function() {
"use strict";

function organisationKey(member, family) {
	const fields = member.fields;
	return fields["hgsd-organisation-key"] || fields[family === "GroupBy" ? "hgsd-group-key" : "hgsd-sort-key"] || fields.title;
}

exports["hgsd-organisation-key"] = function(source, operator) {
	const keys = [];
	source((member, title) => keys.push(member ? organisationKey(member, operator.operand) : title));
	return keys;
};

exports["hgsd-organisation-options"] = function(source, operator, options) {
	let filter = operator.operand.trim();
	const titles = [], keys = [];
	source((member, title) => {
		titles.push(title);
		if (filter) keys.push(organisationKey(member, operator.operands[1]));
	});
	if (!filter || !titles.length) return titles;
	// Only expand a complete sequence of shorthand keys, never operands inside native filters.
	if (/^(?:-?\[[^\[\]]+\]\s*)+$/.test(filter)) {
		filter = filter.replace(/\[([^\[\]]+)\]/g, "[[$1]]");
	}
	if (filter.startsWith("-") || filter.startsWith("+")) filter = "[all[]] " + filter;
	const allowed = new Set(options.wiki.filterTiddlers(filter, options.widget, options.wiki.makeTiddlerIterator(keys)));
	// Only the original members can be offered, in tag order, even when several share a key.
	return titles.filter((title, index) => allowed.has(keys[index]));
};
})();