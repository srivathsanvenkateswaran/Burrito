import { loadLiquidityRisk, loadRecessionRisk } from "src/lib/macroSpec";
const l = loadLiquidityRisk(); console.log("liq", l?.slice(-2));
const r = loadRecessionRisk().rows.at(-1); console.log("rec", r);
