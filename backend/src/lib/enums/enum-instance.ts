export class EnumInstance<T extends Record<string, string>> {
  constructor(private readonly enumObject: T) {}

  asListOf(list: "values"): T[keyof T][] {
    const lists = {
      values: () => Object.values(this.enumObject) as T[keyof T][],
    };

    return lists[list]();
  }
}
