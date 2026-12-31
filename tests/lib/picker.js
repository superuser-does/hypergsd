"use strict";

function results(widget) {
  if (widget.parseTreeNode.tag === "$button" && widget.hasAttribute("data-pick")) return [widget];
  return (widget.children || []).flatMap(results);
}

function addButton(widget) {
  if (widget.parseTreeNode.tag === "$button" && widget.domNodes[0]?.textContent === "add") return widget;
  for (const child of widget.children || []) {
    const button = addButton(child);
    if (button) return button;
  }
}

function click(button) {
  const event = {type: "click"};
  button.invokeActions(button, event);
  if (button.actions) button.invokeActionString(button.actions, button, event);
}

function pick(buttons, value) {
  const button = buttons.find(candidate => candidate.getAttribute("data-pick") === value);
  if (!button) throw new Error("Missing picker result: " + value);
  click(button);
}

function accept(keyboard) {
  keyboard.handleChangeEvent({type: "keydown", key: "Enter", code: "Enter", keyCode: 13,
    ctrlKey: false, altKey: false, shiftKey: false, metaKey: false,
    preventDefault() {}, stopPropagation() {}});
}

module.exports = {results, pick, accept, addButton, click};
