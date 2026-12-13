import bcrypt from "bcryptjs";
import type { Connection } from "mongoose";

// 注册由外部 SSO 负责，测试在本地模拟同步来的普通账号。
export async function createLearner(database: Connection, email: string, password: string) {
  const result = await database.collection("users").insertOne({
    name: "Demo Learner",
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "user",
    status: "active",
    emailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return result.insertedId;
}
