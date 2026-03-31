import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to view your groups");
    }

    const allGroups = await ctx.db.query("groups").collect();
    return allGroups.filter((group) => group.members.includes(userId));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    currency: v.optional(v.string()),
    members: v.optional(v.array(v.id("users"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to create a group");
    }

    const members = args.members ?? [];
    if (!members.includes(userId)) {
      members.push(userId);
    }

    return await ctx.db.insert("groups", {
      name: args.name,
      currency: args.currency ?? "SGD",
      members,
    });
  },
});

export const get = query({
  args: { id: v.id("groups") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to view this group");
    }

    const group = await ctx.db.get(args.id);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.members.includes(userId)) {
      throw new Error("You are not a member of this group");
    }

    return group;
  },
});

export const join = mutation({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to join a group");
    }

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (group.members.includes(userId)) {
      return group._id;
    }

    await ctx.db.patch(args.groupId, {
      members: [...group.members, userId],
    });

    return args.groupId;
  },
});
