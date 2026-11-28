import type * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';

const roots = new WeakMap<Element | DocumentFragment, Root>();

export function render(node: React.ReactElement, container: Element | DocumentFragment) {
    const root = roots.get(container) ?? createRoot(container);
    root.render(node);
    roots.set(container, root);
}

export function unmount(container: Element | DocumentFragment) {
    const root = roots.get(container);
    if (root) {
        roots.delete(container);
        // Callers unmount from inside the root's own commit (Modal.confirm's afterClose), where React refuses a
        // synchronous unmount; let the current render finish first
        void Promise.resolve().then(() => root.unmount());
    }
}
