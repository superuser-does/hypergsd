/*\
title: $:/plugins/yan/hypergsd/modules/widgets/cleanup-days.js
type: application/javascript
module-type: widget
\*/
(function() {
"use strict";

const Widget = require("$:/core/modules/widgets/widget.js").widget;
const preference = "$:/config/hypergsd/cleanup/minimum-days-since-completion";

function CleanupDays(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
CleanupDays.prototype = new Widget();

CleanupDays.prototype.render = function(parent, nextSibling) {
	this.parentDomNode = parent;
	this.computeAttributes();
	this.makeChildWidgets();
	const input = this.document.createElement("input"),
		results = this.document.createElement("div");
	input.setAttribute("type", "number");
	input.setAttribute("min", "0");
	input.setAttribute("max", "100000000");
	input.setAttribute("step", "1");
	input.setAttribute("required", "required");
	input.setAttribute("aria-label", this.getAttribute("label"));
	input.value = this.wiki.getTiddlerText(preference, "");
	if (!input.isTiddlyWikiFakeDom) {
		input.addEventListener("input", () => {
			// A draft must never expose batch actions for the previous threshold.
			results.hidden = !input.validity.valid || !/^\d+$/.test(input.value);
			if (!results.hidden) this.wiki.setText(preference, "text", null, input.value);
		});
		input.addEventListener("blur", () => {
			input.value = this.wiki.getTiddlerText(preference, "");
			results.hidden = false;
		});
	}
	parent.insertBefore(input, nextSibling);
	parent.insertBefore(results, nextSibling);
	this.domNodes.push(input, results);
	this.renderChildren(results, null);
};

CleanupDays.prototype.refresh = function(changedTiddlers) {
	if (Object.keys(this.computeAttributes()).length) return this.refreshSelf();
	const input = this.domNodes[0];
	if (changedTiddlers[preference] && this.document.activeElement !== input) {
		input.value = this.wiki.getTiddlerText(preference, "");
	}
	return this.refreshChildren(changedTiddlers);
};

exports["hgsd-cleanup-days"] = CleanupDays;
})();
