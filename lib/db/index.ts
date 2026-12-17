import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { mergeRelationParts } from "./merge-relations";
import { authRelations } from "./schemas/auth.schema";
import { catalogRelations } from "./schemas/catalog.schema";
import { inquiryRelations } from "./schemas/inquiry.schema";

/** Relations v2 của toàn bộ schema. Thêm file schema có quan hệ thì thêm part vào đây. */
export const relations = mergeRelationParts(authRelations, catalogRelations, inquiryRelations);

/** Drizzle dùng chung. Query trong `modules/<domain>/queries`, ghi trong `modules/<domain>/actions`. */
export const db = drizzle(process.env.DATABASE_URL!, { relations });

export type Database = typeof db;
/** Transaction cùng cấu hình với `db`. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbClient = Database | Transaction;
