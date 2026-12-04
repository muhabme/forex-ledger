import { Navigate, Route, Routes } from "react-router";

import { AppLayout } from "@/components/AppLayout/index.ts";
import { AddExpensePage } from "@/pages/AddExpensePage/index.ts";
import { DashboardPage } from "@/pages/DashboardPage/index.ts";
import { EditExpensePage } from "@/pages/EditExpensePage/index.ts";
import { ExpensesPage } from "@/pages/ExpensesPage/index.ts";

// Unknown paths go to the dashboard rather than an empty page
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="expenses/new" element={<AddExpensePage />} />
        <Route path="expenses/:id/edit" element={<EditExpensePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
