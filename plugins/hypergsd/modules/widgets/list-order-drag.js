/*\
title: $:/plugins/yan/hypergsd/modules/widgets/list-order-drag.js
type: application/javascript
module-type: widget
\*/
(function() {
"use strict";

const Widget = require("$:/core/modules/widgets/widget.js").widget;
const {move} = require("$:/plugins/yan/hypergsd/modules/manual-list-order.js");
const linkSelector = "a[data-hgsd-order-title]";
const groupSelector = "[data-hgsd-order-group]";
const otherControl = "input, textarea, select, button, [contenteditable]:not([contenteditable=false]), a:not(" + linkSelector + ")";

function ListOrderDrag(parseTreeNode, options) {
	this.initialise(parseTreeNode, options);
}
ListOrderDrag.prototype = new Widget();

ListOrderDrag.prototype.render = function(parent, nextSibling) {
	this.parentDomNode = parent;
	this.computeAttributes();
	this.execute();
	const container = this.document.createElement("div");
	container.setAttribute("class", "hgsd-order-rows");
	if (this.getAttribute("grouped") !== "yes") container.setAttribute("data-hgsd-order-group", "flat");
	if ($tw.browser && !container.isTiddlyWikiFakeDom) {
		// Core handles the link's payload and stops dragstart bubbling at the anchor.
		container.addEventListener("dragstart", event => this.start(event), true);
		container.addEventListener("dragenter", event => this.hover(event));
		container.addEventListener("dragover", event => this.hover(event));
		container.addEventListener("dragleave", event => {
			if (this.marker && !this.marker.contains(event.relatedTarget)) this.mark(null);
		});
		container.addEventListener("drop", event => this.drop(event));
	}
	parent.insertBefore(container, nextSibling);
	this.domNodes.push(container);
	this.renderChildren(container, null);
};

ListOrderDrag.prototype.groupFor = function(element) {
	if (element?.closest?.(".hgsd-order-rows") !== this.domNodes[0]) return null;
	return element.closest(groupSelector);
};

ListOrderDrag.prototype.start = function(event) {
	this.clearDrag();
	const link = event.target;
	if (!event.dataTransfer || !link.matches?.(linkSelector) || !this.enabled()) return;
	const group = this.groupFor(link);
	if (!group || link.parentElement?.parentElement !== group) return;
	this.source = {link, group, title: link.getAttribute("data-hgsd-order-title")};
	this.endDrag = () => this.clearDrag();
	link.addEventListener("dragend", this.endDrag, {once: true});
};

ListOrderDrag.prototype.enabled = function() {
	return (this.getVariable("tv-enable-drag-and-drop") || "yes") === "yes";
};

ListOrderDrag.prototype.targetFor = function(event) {
	const source = this.source;
	if (!source || $tw.dragInProgress !== source.link || !event.dataTransfer || this.groupFor(source.link) !== source.group ||
		this.groupFor(event.target) !== source.group || event.target.closest(otherControl)) return null;
	const target = event.target.closest(".gsd-list-item, .hgsd-order-end");
	return target?.parentElement === source.group ? target : null;
};

ListOrderDrag.prototype.hover = function(event) {
	const target = this.targetFor(event);
	const row = this.source?.link.parentElement;
	this.mark(target === row || target === row?.nextElementSibling ? null : target);
	if (target) {
		event.preventDefault();
		event.stopPropagation();
		event.dataTransfer.dropEffect = "move";
	}
};

ListOrderDrag.prototype.mark = function(target) {
	if (this.marker === target) return;
	if (this.marker) {
		this.marker.removeAttribute("data-hgsd-order-marker");
		this.marker.classList.remove("tc-droppable", "tc-dragover");
		this.placeholder.remove();
	}
	if (target) {
		if (!this.placeholder) {
			this.placeholder = this.document.createElement("span");
			this.placeholder.className = "tc-droppable-placeholder hgsd-order-placeholder";
			this.placeholder.setAttribute("aria-hidden", "true");
		}
		target.classList.add("tc-droppable", "tc-dragover");
		target.setAttribute("data-hgsd-order-marker", "");
		target.prepend(this.placeholder);
	}
	this.marker = target;
};

ListOrderDrag.prototype.clearDrag = function() {
	this.mark(null);
	if (this.source) this.source.link.removeEventListener("dragend", this.endDrag);
	this.source = null;
	this.endDrag = null;
};

ListOrderDrag.prototype.drop = function(event) {
	const source = this.source;
	const target = this.targetFor(event);
	this.clearDrag();
	if (!target || !this.enabled() || !hasSingleTitle(event.dataTransfer, source.title)) return;
	event.preventDefault();
	event.stopPropagation();
	const destination = target.querySelector(":scope > " + linkSelector);
	const before = destination?.getAttribute("data-hgsd-order-title") ?? null;
	if (before === null && !target.classList.contains("hgsd-order-end")) return;

	const visible = Array.from(source.group.querySelectorAll(":scope > .gsd-list-item > " + linkSelector), link => link.getAttribute("data-hgsd-order-title"));
	const wiki = this.wiki;
	const sort = this.getVariable("sort-expression") || "";
	const eligible = wiki.filterTiddlers("[function[hgsd-list-eligible]]", this);
	const automatic = sort ? wiki.filterTiddlers("[all[]] " + sort, this, wiki.makeTiddlerIterator(eligible)) : eligible;
	const groupKind = source.group.getAttribute("data-hgsd-order-group");
	if (groupKind !== "flat") {
		const scope = new Widget({}, {wiki, parentWidget: this, document: this.document});
		scope.setVariable("current-group", source.group.getAttribute("data-hgsd-order-group-title") || "");
		const context = new Widget({}, {wiki, parentWidget: scope, document: this.document});
		const membership = groupKind === "named" ? "match<current-group>" : "else[hgsd-keyless]match[hgsd-keyless]";
		const current = new Set(wiki.filterTiddlers("[all[]] :filter[subfilter<group-filter>" + membership + "] " + sort,
			context, wiki.makeTiddlerIterator(eligible)));
		if (visible.length !== current.size || !visible.every(title => current.has(title))) return;
	} else if (visible.length !== automatic.length) return;
	move(wiki, this.getVariable("manual-order-title"), automatic, visible, source.title, before);
};

function hasSingleTitle(transfer, title) {
	const payload = transfer.getData("text/vnd.tiddler");
	if (!payload) return transfer.getData("text/plain") === $tw.utils.stringifyList([title]);
	try { return JSON.parse(payload)?.title === title; } catch { return false; }
}

ListOrderDrag.prototype.destroy = function(options) {
	this.clearDrag();
	Widget.prototype.destroy.call(this, options);
};

exports["hgsd-order-rows"] = ListOrderDrag;
})();
