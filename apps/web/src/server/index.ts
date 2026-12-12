import { fileURLToPath } from "node:url";
import { createLabServer } from "./http";
import { getProvider } from "./provider";

const provider = getProvider(process.env);
const server = createLabServer(fileURLToPath(new URL(".", import.meta.url)), provider);
server.listen(Number(process.env.PORT ?? 8080), process.env.HOST ?? "127.0.0.1", () => {
  console.info(JSON.stringify({ event: "ready", liveAvailable: !!provider }));
});
process.once("SIGTERM", () => server.close());
