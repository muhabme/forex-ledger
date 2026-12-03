import { queryOptions } from "@tanstack/react-query";

import { fetchCategories } from "@/api/services/categories.service.ts";

export const categoriesQueryKeys = {
  all: () => ["categories"] as const,
};

export const categoriesQueryOptions = {
  list: () =>
    queryOptions({
      queryKey: categoriesQueryKeys.all(),
      queryFn: fetchCategories,
    }),
};
