/*\
title: $:/plugins/yan/hypergsd/modules/list-filter-types.js
type: application/javascript
module-type: filteroperator
\*/
(function() {
"use strict";

const typeTag = "$:/tags/hypergsd/Types";
// An unfamiliar operator may emit new titles, so only recognise selectors and sorts used by the list filters.
const rowOperators = new Set(["tag", "field", "gsd_status", "gsd_complete", "gsd_project", "gsd_contact", "has", "prefix", "days", "sort", "nsort"]);

function isLiteral(operand) {
	return operand && !operand.variable && !operand.multiValuedVariable && !operand.indirect;
}

function preservesRows(operation) {
	const operand = operation.operands[0];
	return rowOperators.has(operation.operator) || (operation.operator === "is" &&
		isLiteral(operand) && (operand.text === "system" || operand.text === "draft"));
}

exports["hgsd-list-filter-types"] = function(source, operator, options) {
	const wiki = options.wiki;
	let runs;
	try {
		runs = wiki.parseFilter(operator.operand);
	} catch {
		return [];
	}
	const types = new Set();
	for (const run of runs) {
		// These runs can only remove titles from the accumulated results.
		if (run.prefix === "-" || run.prefix === ":filter") {
			continue;
		}
		if (!run.operators.every(preservesRows)) {
			return [];
		}
		if ((run.prefix === "+" || run.prefix === ":and") && types.size) {
			continue;
		}
		const first = run.operators[0];
		if (run.prefix || !first || first.operator !== "tag" || first.prefix || first.suffix || first.regexp || first.operands.length !== 1) {
			return [];
		}
		const operand = first.operands[0];
		const member = isLiteral(operand) && wiki.getTiddler(operand.text);
		if (!member || !member.hasTag(typeTag) || !member.fields["hgsd-type"]) {
			return [];
		}
		types.add(member.fields["hgsd-type"]);
	}
	return Array.from(types);
};
})();