import { Plugin } from "@opencode/plugin";
import { OpenRouterPlugin } from "./subtype/OpenRouterPlugin";

export default Plugin.define({
  id: "openrouter",
  async setup(ctx) {
    return await new OpenRouterPlugin().setup(ctx);
  },
});
