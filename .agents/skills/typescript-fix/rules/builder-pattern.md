---
name: builder-pattern
description: Type-safe chainable builder pattern tracking accumulated state
---

# Type-Safe Builder Pattern

Each chained method returns a new generic instantiation that extends the accumulated type.

## Accumulating builder with literal keys
```ts
interface User { id: string; name: string }
interface Post { id: string; title: string; authorId: string }
interface DbShape {
  users: Record<string, User>;
  posts: Record<string, Post>;
}

export class DbSeeder<TDatabase extends DbShape> {
  public users: DbShape["users"] = {};
  public posts: DbShape["posts"] = {};

  addUser = <Id extends string>(id: Id, user: Omit<User, "id">):
    DbSeeder<TDatabase & { users: TDatabase["users"] & Record<Id, User> }> => {
    this.users[id] = { ...user, id };
    return this;
  };

  addPost = <Id extends string>(id: Id, post: Omit<Post, "id">):
    DbSeeder<TDatabase & { posts: TDatabase["posts"] & Record<Id, Post> }> => {
    this.posts[id] = { ...post, id };
    return this;
  };

  transact = async () => ({
    users: this.users as TDatabase["users"],
    posts: this.posts as TDatabase["posts"],
  });
}
```
`<Id extends string>` captures the literal ID (`"matt"`, not `string`); intersection `&` accumulates previous keys. `result.users.matt` and `result.posts.post1` are typed.

## Enforcing required steps with `this` parameter
```ts
interface QueryState { table: string | null; columns: string[]; whereClause: string | null }

class QueryBuilder<TState extends QueryState> {
  private constructor(private state: TState) {}
  static create() {
    return new QueryBuilder({ table: null, columns: [], whereClause: null });
  }
  from<T extends string>(table: T) {
    return new QueryBuilder<TState & { table: T }>({ ...this.state, table });
  }
  select<C extends string[]>(...columns: C) {
    return new QueryBuilder<TState & { columns: C }>({ ...this.state, columns });
  }
  where<W extends string>(clause: W) {
    return new QueryBuilder<TState & { whereClause: W }>({ ...this.state, whereClause: clause });
  }
  build(this: QueryBuilder<TState & { table: string }>): string {
    const cols = this.state.columns.length ? this.state.columns.join(", ") : "*";
    let sql = `SELECT ${cols} FROM ${this.state.table}`;
    if (this.state.whereClause) sql += ` WHERE ${this.state.whereClause}`;
    return sql;
  }
}
// QueryBuilder.create().select("id").build(); // Error: no table
```

Required-field pattern: track configured keys via generic `TConfigured extends Partial<Record<keyof Config, true>>`, each setter returns `Builder<TConfigured & { field: true }>`, and `build(this: Builder<{ host: true; port: true }>)` restricts callability. Setter bodies may cast `this as any`.

## Pitfalls
- Constrain the generic (`<TDatabase extends DbShape>`) so indexed access `TDatabase["users"]` is legal.
- Return `this` directly only loses the extended type; return the new generic instantiation.
- Runtime objects don't match compile-time types; cast in terminal methods (`as TDatabase["users"]`).
- Default generic params can seed initial state: `<TDatabase extends DbShape = { users: { defaultUser: User }; posts: {} }>`.
