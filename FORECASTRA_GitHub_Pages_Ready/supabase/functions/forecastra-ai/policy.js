export function selectUsageKeyHash(verifiedUserId, accountUsageKeyHash, anonymousUsageKeyHash) {
  return typeof verifiedUserId === "string" && verifiedUserId
    ? accountUsageKeyHash
    : anonymousUsageKeyHash;
}

export function shouldConsumeDailyQuota(ownerAccess) {
  return ownerAccess !== true;
}

export function buildOwnerUsage() {
  return {
    allowed: true,
    owner_access: true,
    research_ai: { used: 0, limit: null, remaining: null, unlimited: true },
    advanced_graphs: { used: 0, limit: null, remaining: null, unlimited: true },
    simple_charts: { unlimited: true },
    timezone: "Asia/Kolkata",
  };
}

export function getResponseDepthPolicy(requestedDepth, question = "") {
  const responseDepth = ["concise", "standard", "deep"].includes(String(requestedDepth || ""))
    ? String(requestedDepth)
    : "standard";
  const asksForDepth = responseDepth === "deep" ||
    /\b(detailed|in-depth|step-by-step|deep dive|comprehensive|full analysis|explain why|why does|how does)\b/i.test(String(question));
  const responseDepthGuidance = responseDepth === "concise"
    ? "QUICK ANSWER: Use about 2–4 short sentences. Give the direct answer and only the essential evidence or caveat."
    : responseDepth === "deep"
      ? "DEEP ANALYSIS: Give a substantially fuller explanation with scientific reasoning, relevant comparisons, assumptions, source dates and important limitations. Use short sections only when useful. Do not invent missing evidence or numerical values."
      : "STANDARD ANSWER: Give a clear explanation in about 3–6 sentences, with the main evidence and any important limitation.";
  const responseTokenBudget = responseDepth === "concise" ? 450 : responseDepth === "deep" ? 1800 : (asksForDepth ? 1100 : 850);
  return { responseDepth, responseDepthGuidance, responseTokenBudget, asksForDepth };
}
