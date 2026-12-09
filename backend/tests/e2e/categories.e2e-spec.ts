import { describe, expect, it } from "@jest/globals";

import { DefaultCategory } from "@/modules/categories/enums/default-category.enum.js";

import { useTestApp } from "../helpers/app.js";
import { categoryId, createExpense } from "../helpers/factories.js";

describe("/api/categories", () => {
  const t = useTestApp();

  it("lists the default categories, sorted by name", async () => {
    const response = await t.api().get("/api/categories").expect(200);
    const names = (response.body as { name: string }[]).map(({ name }) => name);

    expect(names).toEqual(Object.values(DefaultCategory));
  });

  it("moves its expenses to moveTo before deleting", async () => {
    const shopping = await categoryId(t, "Shopping");
    const other = await categoryId(t, "Other");
    const expense = await createExpense(t, { categoryId: shopping });

    await t
      .api()
      .delete(`/api/categories/${shopping}?moveTo=${other}`)
      .expect(204);

    const response = await t.api().get(`/api/expenses/${expense.id}`);

    expect(response.body).toMatchObject({ categoryId: other });
  });
});
