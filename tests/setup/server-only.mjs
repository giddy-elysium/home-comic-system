import { registerHooks } from "node:module";

const stub = new URL("./empty.cjs", import.meta.url).href;

registerHooks({
  resolve(specifier, context, next) {
    return specifier === "server-only" ? { url: stub, shortCircuit: true } : next(specifier, context);
  }
});
