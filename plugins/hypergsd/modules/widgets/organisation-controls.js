/*\
title: $:/plugins/yan/hypergsd/modules/widgets/organisation-controls.js
type: application/javascript
module-type: widget
\*/
(function() {
"use strict";

const Select = require("$:/core/modules/widgets/select.js").select;
const Radio = require("$:/core/modules/widgets/radio.js").radio;

// Core writes the user's choices, but its reads would restore an unavailable saved value over the resolved choice.
function OrganisationSelect(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
OrganisationSelect.prototype = new Select();
OrganisationSelect.prototype.setSelectValue = function() {
	this.getSelectDomNode().value = this.selectDefault;
};

function GroupRadio(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
GroupRadio.prototype = new Radio();
GroupRadio.prototype.getValue = function() {
	return this.radioDefault;
};

exports["hgsd-organisation-select"] = OrganisationSelect;
exports["hgsd-group-radio"] = GroupRadio;
})();