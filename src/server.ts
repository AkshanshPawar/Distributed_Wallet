import { app } from "./app.js";
import { PORT } from "./config/env.js";
import { closePrismaClients, connectPrismaClients } from "./shared/database/prisma-client.js";

async function createServer() {
  try {
    await connectPrismaClients();

    app.listen(PORT, () => {
      console.log(`Server is running at port ${PORT}`);
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    await closePrismaClients();
    process.exit(1);
  }
}

createServer();

process.on('SIGTERM', async () => {
    console.log('SIGTERM signal received');
    await closePrismaClients();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('SIGINT signal received');
    await closePrismaClients();
    process.exit(0);
});

