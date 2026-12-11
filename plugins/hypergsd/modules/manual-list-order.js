/*\
title: $:/plugins/yan/hypergsd/modules/manual-list-order.js
type: application/javascript
module-type: library
\*/
(function() {
"use strict";

exports.applyOrder = function(automatic, saved) {
	const remaining = new Set(automatic);
	const arranged = saved.filter(title => remaining.delete(title));
	return arranged.concat(Array.from(remaining));
};

exports.move = function(wiki, record, automatic, visible, source, before) {
	const sourceIndex = visible.indexOf(source);
	const destinationIndex = before === null ? visible.length : visible.indexOf(before);
	if (sourceIndex < 0 || destinationIndex < 0 || destinationIndex === sourceIndex || destinationIndex === sourceIndex + 1) return false;

	const eligible = new Set(automatic);
	if (!visible.every(title => eligible.has(title))) return false;

	const arrangedGroup = visible.slice();
	arrangedGroup.splice(sourceIndex, 1);
	arrangedGroup.splice(destinationIndex - (sourceIndex < destinationIndex ? 1 : 0), 0, source);

	// Replace only the group's slots, including when saved rows are temporarily out of scope.
	const sequence = Array.from(new Set(wiki.getTiddlerList(record).concat(automatic)));
	const group = new Set(visible);
	let position = 0;
	const list = sequence.map(title => group.has(title) ? arrangedGroup[position++] : title);
	wiki.addTiddler(new $tw.Tiddler(wiki.getCreationFields(), wiki.getTiddler(record), {title: record, list}, wiki.getModificationFields()));
	return true;
};
})();
