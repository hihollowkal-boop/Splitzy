import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { Id } from "./_generated/dataModel";

export const listByGroup = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to view expenses");
    }

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.members.includes(userId)) {
      throw new Error("You are not a member of this group");
    }

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();

    const settlements = await ctx.db
      .query("settlements")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();

    return { expenses, settlements };
  },
});

export const addExpense = mutation({
  args: {
    groupId: v.id("groups"),
    amount: v.number(),
    description: v.string(),
    category: v.string(),
    splits: v.array(
      v.object({
        userId: v.id("users"),
        amount: v.number(),
      })
    ),
    date: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to add an expense");
    }

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.members.includes(userId)) {
      throw new Error("You are not a member of this group");
    }

    return await ctx.db.insert("expenses", {
      groupId: args.groupId,
      paidBy: userId,
      amount: args.amount,
      description: args.description,
      category: args.category,
      splits: args.splits,
      date: args.date ?? Date.now(),
    });
  },
});

export const addSettlement = mutation({
  args: {
    groupId: v.id("groups"),
    paidTo: v.id("users"),
    amount: v.number(),
    date: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to add a settlement");
    }

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.members.includes(userId)) {
      throw new Error("You are not a member of this group");
    }

    if (!group.members.includes(args.paidTo)) {
      throw new Error("The recipient is not a member of this group");
    }

    return await ctx.db.insert("settlements", {
      groupId: args.groupId,
      paidBy: userId,
      paidTo: args.paidTo,
      amount: args.amount,
      date: args.date ?? Date.now(),
    });
  },
});

export const getBalances = query({
  args: { groupId: v.id("groups") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Please sign in to view balances");
    }

    const group = await ctx.db.get(args.groupId);
    if (!group) {
      throw new Error("Group not found");
    }

    if (!group.members.includes(userId)) {
      throw new Error("You are not a member of this group");
    }

    const expenses = await ctx.db
      .query("expenses")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();

    const settlements = await ctx.db
      .query("settlements")
      .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
      .collect();

    // Track net balance for each user (positive = owed money, negative = owes money)
    const balances: Record<string, number> = {};

    // Initialize balances for all members
    for (const memberId of group.members) {
      balances[memberId] = 0;
    }

    // Process expenses
    for (const expense of expenses) {
      // Payer is owed the full amount
      balances[expense.paidBy] = (balances[expense.paidBy] ?? 0) + expense.amount;

      // Each person in splits owes their share
      for (const split of expense.splits) {
        balances[split.userId] = (balances[split.userId] ?? 0) - split.amount;
      }
    }

    // Process settlements
    for (const settlement of settlements) {
      // Payer reduces what they owe (or increases what they're owed)
      balances[settlement.paidBy] = (balances[settlement.paidBy] ?? 0) + settlement.amount;
      // Recipient reduces what they're owed (or increases what they owe)
      balances[settlement.paidTo] = (balances[settlement.paidTo] ?? 0) - settlement.amount;
    }

    // Calculate who owes who (simplified debts)
    const debts: Array<{
      from: Id<"users">;
      to: Id<"users">;
      amount: number;
    }> = [];

    // Separate into creditors (positive balance) and debtors (negative balance)
    const creditors: Array<{ userId: Id<"users">; amount: number }> = [];
    const debtors: Array<{ userId: Id<"users">; amount: number }> = [];

    for (const [id, balance] of Object.entries(balances)) {
      const memberId = id as Id<"users">;
      if (balance > 0.01) {
        creditors.push({ userId: memberId, amount: balance });
      } else if (balance < -0.01) {
        debtors.push({ userId: memberId, amount: -balance });
      }
    }

    // Sort by amount (largest first) for efficient matching
    creditors.sort((a, b) => b.amount - a.amount);
    debtors.sort((a, b) => b.amount - a.amount);

    // Match debtors to creditors
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const debtor = debtors[i];
      const creditor = creditors[j];
      const amount = Math.min(debtor.amount, creditor.amount);

      if (amount > 0.01) {
        debts.push({
          from: debtor.userId,
          to: creditor.userId,
          amount: Math.round(amount * 100) / 100,
        });
      }

      debtor.amount -= amount;
      creditor.amount -= amount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    return {
      balances: Object.fromEntries(
        Object.entries(balances).map(([id, amount]) => [
          id,
          Math.round(amount * 100) / 100,
        ])
      ),
      debts,
    };
  },
});
