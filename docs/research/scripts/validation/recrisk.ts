import { recessionRisk } from "src/lib/macro";
import { loadFred } from "src/lib/data";
const r = recessionRisk({ t10y3m: loadFred("t10y3m").rows, unrate: loadFred("unrate").rows, icsa: loadFred("icsa").rows, nfci: loadFred("nfci").rows });
console.log(r.slice(-3));
