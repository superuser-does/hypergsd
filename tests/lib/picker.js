"use strict";

function results(widget) {
  if (widget.parseTreeNode.tag === "$button" && widget.hasAttribute("data-pick")) return [widget];
  return (widget.children || []).flatMap(results);
}

function pick(buttons, value) {
  const button = buttons.find(candidate => candidate.getAttribute("data-pick") === value);
  if (!button) throw new Error("Missing picker result: " + value);
  button.invokeActionString(button.actions, button, {type: "click"});
}

function accept(keyboard) {
  keyboard.handleChangeEvent({type: "keydown", key: "Enter", code: "Enter", keyCode: 13,
    ctrlKey: false, altKey: false, shiftKey: false, metaKey: false,
    preventDefault() {}, stopPropagation() {}});
}

module.exports = {results, pick, accept};
