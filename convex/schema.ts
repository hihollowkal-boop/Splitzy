import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  groups: defineTable({
    name: v.string(),
    currency: v.string(),
    members: v.array(v.id("users")),
  }).index("by_member", ["members"]),

  expenses: defineTable({
    groupId: v.id("groups"),
    paidBy: v.id("users"),
    amount: v.number(),
    description: v.string(),
    category: v.string(),
    splits: v.array(
      v.object({
        userId: v.id("users"),
        amount: v.number(),
      })
    ),
    date: v.number(),
  }).index("by_group", ["groupId"]),

  settlements: defineTable({
    groupId: v.id("groups"),
    paidBy: v.id("users"),
    paidTo: v.id("users"),
    amount: v.number(),
    date: v.number(),
  }).index("by_group", ["groupId"]),
});
