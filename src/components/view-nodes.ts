// A view's test without a browser: nodes that only keep what is shown and what a click or a typed
// value does. Used with "@vitest-environment view".
import { vi, type Mock } from "vitest";
import { createRenderer, nextTick } from "vue";

type Listener = (event: object) => void;
export class ViewNode {
  parent: ViewNode | null = null;
  children: ViewNode[] = [];
  props: Record<string, unknown> = {};
  listeners: Record<string, Listener> = {};
  value = "";
  /** For v-show. */
  style: Record<string, string> = {};
  constructor(public tag: string, public own = "") {}
  addEventListener(name: string, listener: Listener) { this.listeners[name] = listener; }
  setAttribute() {}
  contains() { return false; }
  focus() {}
  scrollIntoView() {}
  querySelector() { return null; }
  /** A list's choices, as v-model reads them. */
  get options() { return this.all("option"); }
  getRootNode() { return {}; }
  get text(): string { return this.own + this.children.map((c) => c.text).join(""); }
  hasClass(cls: string) { return String(this.props.class ?? "").split(" ").includes(cls); }
  /** Every node under it with this tag, and this class if given. */
  all(tag: string, cls = ""): ViewNode[] {
    return this.children.flatMap((c) => [...(c.tag === tag && (!cls || c.hasClass(cls)) ? [c] : []), ...c.all(tag, cls)]);
  }
}
const detach = (node: ViewNode) => {
  if (node.parent) node.parent.children = node.parent.children.filter((c) => c !== node);
  node.parent = null;
};
export const { createApp: createViewApp } = createRenderer<ViewNode, ViewNode>({
  createElement: (tag) => new ViewNode(tag),
  createText: (text) => new ViewNode("#text", text),
  createComment: () => new ViewNode("#comment"),
  setText: (node, text) => { node.own = text; },
  setElementText: (node, text) => { node.children = []; node.own = text; },
  parentNode: (node) => node.parent,
  nextSibling: (node) => (node.parent ? (node.parent.children[node.parent.children.indexOf(node) + 1] ?? null) : null),
  insert: (node, parent, anchor) => {
    detach(node);
    node.parent = parent;
    const at = anchor ? parent.children.indexOf(anchor) : -1;
    if (at < 0) parent.children.push(node);
    else parent.children.splice(at, 0, node);
  },
  remove: detach,
  patchProp: (node, key, _before, value) => { node.props[key] = value; },
  // Shapes that never change (a flag, a small drawing): one node, nothing to read in it.
  insertStaticContent: (_content, parent, anchor) => {
    const node = new ViewNode("#static");
    node.parent = parent;
    const at = anchor ? parent.children.indexOf(anchor) : -1;
    parent.children.splice(at < 0 ? parent.children.length : at, 0, node);
    return [node, node];
  },
});
export const click = async (node: ViewNode) => { (node.props.onClick as Listener)({ stopPropagation() {} }); await nextTick(); };
/**
 * The overlay just mounted listens to everything: it says so itself. A part it loads first can take long on a busy
 * computer, and what is sent to it before that is lost: no wait afterwards brings it back.
 */
export const overlayReady = (invoke: Mock) =>
  vi.waitFor(() => { if (!invoke.mock.calls.some(([command]) => command === "overlay_ready")) throw new Error("The overlay doesn't listen yet"); }, 25_000);
/** A value typed or chosen, then left (its change event). */
export const enter = async (node: ViewNode, value: string) => { ((node.props.onChange ?? node.props.onInput) as Listener)({ target: { value } }); await nextTick(); };
