/*\
title: $:/plugins/yan/hypergsd/modules/widgets/ordered-list.js
type: application/javascript
module-type: widget
\*/
(function() {
"use strict";

const List = require("$:/core/modules/widgets/list.js").list;
const {applyOrder} = require("$:/plugins/yan/hypergsd/modules/manual-list-order.js");

function OrderedList(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
OrderedList.prototype = new List();
OrderedList.prototype.getTiddlerList = function() {
	const automatic = List.prototype.getTiddlerList.call(this);
	const saved = this.wiki.getTiddlerList(this.getVariable("manual-order-title"));
	return saved.length ? applyOrder(automatic, saved) : automatic;
};

exports["hgsd-ordered-list"] = OrderedList;
})();
