/*\
title: $:/plugins/yan/hypergsd/modules/storyviews/pick-scroll.js
type: application/javascript
module-type: storyview
\*/
"use strict";

function PickScroll(listWidget) {
	this.listWidget = listWidget;
}

// The selected class is only current after the list has updated its buttons.
PickScroll.prototype.renderEnd = PickScroll.prototype.refreshEnd = function(changedTiddlers) {
	const list = this.listWidget;
	if (changedTiddlers && !changedTiddlers[list.getVariable("selectionStateTitle")]) return;
	const target = list.parentDomNode.querySelector(".tc-list-item-selected");
	if (target) list.dispatchEvent({type: "tm-scroll", target, paramObject: {animationDuration: "0"}});
};

exports["hgsd-pick-scroll"] = PickScroll;
