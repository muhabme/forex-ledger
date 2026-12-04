import { BrowserRouter } from "react-router";

import { AppRoutes } from "@/AppRoutes.tsx";
import { HealthGate } from "@/components/HealthGate/index.ts";
import { HomeCurrencyGate } from "@/components/HomeCurrencyGate/index.ts";

function App() {
  return (
    <HealthGate>
      <HomeCurrencyGate>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </HomeCurrencyGate>
    </HealthGate>
  );
}

export default App;
