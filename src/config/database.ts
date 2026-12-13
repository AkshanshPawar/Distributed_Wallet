// import { PrismaClient } from "../../generated/prisma/client.js";
// import { PrismaMariaDb } from "@prisma/adapter-mariadb";
// import { DATABASE_URL } from "./env.js";

// const adapter = new PrismaMariaDb(DATABASE_URL);

// export const prisma = new PrismaClient({
//   adapter,
// });

// export async function connectDatabase() {
//   try {
//     await prisma.$connect();
//     console.log("Database connected sucessfully");
//   } catch (error) {
//     console.error("Fail to connect database", error);
//     process.exit(1);
//   }
// } 