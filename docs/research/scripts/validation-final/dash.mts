process.chdir("~/Documents/Personal/Finance/burrito-itc");
const { dashboardInputs } = await import("src/lib/riskDashboardSpec.ts");
const { groupScores } = await import("src/lib/riskGroups.ts");
const inputs = dashboardInputs();
for (const d of process.argv.slice(2)) {
  const s = groupScores(inputs, d);
  console.log(d, JSON.stringify(s.groups), "summary", s.summary);
}
