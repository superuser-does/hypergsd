/*\
title: $:/plugins/yan/hypergsd/modules/startup/window.js
type: application/javascript
module-type: startup
\*/
(function(){

"use strict";

exports.name = "hgsd-window-template";
exports.platforms = ["browser"];
exports.after = ["startup"];
exports.before = ["windows"];
exports.synchronous = true;

exports.startup = function() {
	// Core owns window lifecycle and synchronisation; only supply the missing rendering context.
	$tw.rootWidget.addEventListener("tm-open-window", function(event) {
		if (!event.paramObject || !event.paramObject.template) {
			event.paramObject = Object.assign({}, event.paramObject, {
				template: "$:/plugins/yan/hypergsd/ui/window-template"
			});
		}
		return true;
	});
};

})();