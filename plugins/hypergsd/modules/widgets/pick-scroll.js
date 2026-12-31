/*\
title: $:/plugins/yan/hypergsd/modules/widgets/pick-scroll.js
type: application/javascript
module-type: widget
\*/
(function() {
"use strict";

const Widget = require("$:/core/modules/widgets/widget.js").widget;

function PickScroll(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
PickScroll.prototype = new Widget();

PickScroll.prototype.render = function(parent) {
	this.parentDomNode = parent;
	this.refresh();
};

PickScroll.prototype.refresh = function() {
	const changed = this.computeAttributes();
	if (!$tw.browser || !changed.selection || this.parentDomNode.isTiddlyWikiFakeDom) return false;
	const menu = this.parentDomNode;
	const selected = menu.querySelector(".tc-list-item-selected");
	if (!selected) return false;
	// Keep focus in the input and avoid scrolling the surrounding story or modal.
	const top = menu.getBoundingClientRect().top + menu.clientTop;
	const bottom = top + menu.clientHeight;
	const bounds = selected.getBoundingClientRect();
	if (bounds.top < top) menu.scrollTop += Math.floor(bounds.top - top);
	else if (bounds.bottom > bottom) menu.scrollTop += Math.ceil(bounds.bottom - bottom);
	return false;
};

exports["hgsd-pick-scroll"] = PickScroll;
})();
