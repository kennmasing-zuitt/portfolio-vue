import { getCurrentScope, onScopeDispose } from "vue";

// Adds a listener now and removes it, with the same handler and options, when the
// calling component (or effect scope) is disposed.
export function useEventListener(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    const stop = () => target.removeEventListener(type, handler, options);
    if (getCurrentScope()) onScopeDispose(stop);
    return stop;
}
