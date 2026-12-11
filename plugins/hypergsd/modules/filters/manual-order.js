/*\
title: $:/plugins/yan/hypergsd/modules/filters/manual-order.js
type: application/javascript
module-type: filteroperator
\*/
(function() {
"use strict";

exports["hgsd-manual-order"] = function(source, operator, options) {
	const remaining = new Set();
	source((tiddler, title) => remaining.add(title));
	const arranged = [];
	for (const title of options.wiki.getTiddlerList(operator.operand)) {
		if (remaining.delete(title)) arranged.push(title);
	}
	return arranged.concat(Array.from(remaining));
};
})();
