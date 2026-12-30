// The main page: the Hubso app. It also passes the real test results (from npm run eval) to the home page.
// Only the summary numbers are passed; the rows of the test file stay on the server.
import { Checker } from "@/components/checker";
import type { EvalSummary } from "@/components/home-view";
import evalResult from "@/test-data/eval-real-model.json";

const evalSummary: EvalSummary | null =
  evalResult && typeof evalResult.caught === "number"
    ? {
        caught: evalResult.caught,
        total: evalResult.total,
        falseAlarms: evalResult.falseAlarms,
        verdictsRight: evalResult.verdictsRight,
        contracts: evalResult.contracts,
        model: evalResult.model,
        date: evalResult.date,
      }
    : null;

export default function Page() {
  return <Checker evalSummary={evalSummary} />;
}
