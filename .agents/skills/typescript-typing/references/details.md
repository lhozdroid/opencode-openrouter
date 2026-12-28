# TypeScript Typing — Detailed Patterns

## Type-Safe Event Emitter

```typescript
type EventMap = {
  "user:created": { id: string; name: string };
  "user:updated": { id: string };
  "user:deleted": { id: string };
};

class TypedEventEmitter<T extends Record<string, any>> {
  // No prototype: event names like "toString" never hit inherited members.
  private listeners: { [K in keyof T]?: Array<(data: T[K]) => void> } = Object.create(null);

  on<K extends keyof T>(event: K, callback: (data: T[K]) => void): void {
    (this.listeners[event] ??= []).push(callback);
  }

  emit<K extends keyof T>(event: K, data: T[K]): void {
    this.listeners[event]?.forEach((callback) => callback(data));
  }
}

const emitter = new TypedEventEmitter<EventMap>();
emitter.on("user:created", (data) => console.log(data.id, data.name));
emitter.emit("user:created", { id: "1", name: "John" });
// emitter.emit("user:created", { id: "1" }); // error: missing 'name'
```

## Type-Safe API Client

```typescript
export {}; // module, so top-level await is allowed

type HTTPMethod = "GET" | "POST" | "PUT" | "DELETE";
type User = { id: string; name: string; email: string };

type EndpointConfig = {
  "/users": {
    GET: { response: User[] };
    POST: { body: { name: string; email: string }; response: User };
  };
  "/users/:id": {
    GET: { params: { id: string }; response: User };
    PUT: { params: { id: string }; body: Partial<User>; response: User };
    DELETE: { params: { id: string }; response: void };
  };
};

type ExtractResponse<T> = T extends { response: infer R } ? R : never;

// Options as declared by the endpoint: required, optional, or absent.
type RequestOptions<E> = Pick<E, keyof E & ("params" | "body")>;
type RequestArgs<E> = [keyof RequestOptions<E>] extends [never]
  ? []
  : {} extends RequestOptions<E>
    ? [options?: RequestOptions<E>]
    : [options: RequestOptions<E>];

// True when T is a union of two or more members.
type IsUnion<T, U = T> = T extends unknown ? ([U] extends [T] ? false : true) : never;
// T when a single literal, never for a union.
type NoUnion<T> = [IsUnion<T>] extends [false] ? T : never;

type EndpointSpec = { params?: unknown; body?: unknown; response: unknown };
type EndpointMap = Record<string, Partial<Record<HTTPMethod, EndpointSpec>>>;

class APIClient<Config extends EndpointMap> {
  async request<
    Path extends keyof Config & string,
    Method extends keyof Config[Path] & HTTPMethod,
  >(
    path: Path & NoUnion<Path>,
    method: Method & NoUnion<Method>,
    // NonNullable keeps options for methods declared optional (`GET?: ...`).
    ...[options]: RequestArgs<NonNullable<Config[Path][Method]>>
  ): Promise<ExtractResponse<Config[Path][Method]>> {
    return {} as any; // implementation omitted
  }
}

const api = new APIClient<EndpointConfig>();
const users = await api.request("/users", "GET"); // User[]
const newUser = await api.request("/users", "POST", {
  body: { name: "John", email: "john@example.com" },
}); // User
const user = await api.request("/users/:id", "GET", { params: { id: "123" } }); // User
```

For the type-safe builder pattern, use `typescript-fix` (`rules/builder-pattern.md`).

## Deep Readonly / Partial

`DeepReadonlyValue` conditions a naked type parameter (`V`), so it distributes over unions (optional property = `X | undefined`). Functions/constructors (`Function` covers both) stay as-is. Apply only to object types: these map `T`'s properties, not `T` itself. `DeepPartial` handles arrays/tuples without `?` so elements stay present and tuple length is kept.

```typescript
type DeepReadonly<T> = { readonly [P in keyof T]: DeepReadonlyValue<T[P]> };
type DeepReadonlyValue<V> = V extends Function
  ? V
  : V extends object
    ? DeepReadonly<V>
    : V;

type DeepPartial<T> = { [P in keyof T]?: DeepPartialValue<T[P]> };
type DeepPartialValue<V> = V extends Function
  ? V
  : V extends readonly unknown[]
    ? { [I in keyof V]: DeepPartialValue<V[I]> }
    : V extends object
      ? DeepPartial<V>
      : V;

interface Config {
  server: { host: string; port: number; ssl: { enabled: boolean; cert: string } };
  database: { url: string; pool: { min: number; max: number } };
  cache?: { ttl: number; hosts: string[] };
}

type ReadonlyConfig = DeepReadonly<Config>; // nested readonly, including optional cache
type PartialConfig = DeepPartial<Config>; // nested optional, including optional cache
```

## Type-Safe Form Validation

```typescript
type ValidationRule<T> = { validate: (value: T) => boolean; message: string };
type FieldValidation<T> = { [K in keyof T]?: ValidationRule<T[K]>[] };
type ValidationErrors<T> = { [K in keyof T]?: string[] };

class FormValidator<T extends Record<string, any>> {
  constructor(private rules: FieldValidation<T>) {}

  validate(data: T): ValidationErrors<T> | null {
    const errors: ValidationErrors<T> = {};
    let hasErrors = false;

    for (const key in this.rules) {
      const fieldRules = this.rules[key];
      const value = data[key];
      if (!fieldRules) continue;

      const fieldErrors: string[] = [];
      for (const rule of fieldRules) {
        if (!rule.validate(value)) fieldErrors.push(rule.message);
      }
      if (fieldErrors.length > 0) {
        errors[key] = fieldErrors;
        hasErrors = true;
      }
    }
    return hasErrors ? errors : null;
  }
}

interface LoginForm {
  email: string;
  password: string;
}

const validator = new FormValidator<LoginForm>({
  email: [
    { validate: (v) => v.includes("@"), message: "Email must contain @" },
    { validate: (v) => v.length > 0, message: "Email is required" },
  ],
  password: [
    { validate: (v) => v.length >= 8, message: "Password must be at least 8 characters" },
  ],
});

const errors = validator.validate({ email: "invalid", password: "short" });
// Type: { email?: string[]; password?: string[]; } | null
```

## Discriminated Unions

```typescript
type AsyncState<T> =
  | { status: "success"; data: T }
  | { status: "error"; error: string }
  | { status: "loading" };

function handleState<T>(state: AsyncState<T>): void {
  switch (state.status) {
    case "success":
      console.log(state.data); // T
      break;
    case "error":
      console.log(state.error); // string
      break;
    case "loading":
      console.log("Loading...");
      break;
  }
}
```

## `infer` Helpers

```typescript
type ElementType<T> = T extends (infer U)[] ? U : never;
type PromiseType<T> = T extends Promise<infer U> ? U : never;
type InferParameters<T> = T extends (...args: infer P) => unknown ? P : never;

type Num = ElementType<number[]>; // number
type AsyncNum = PromiseType<Promise<number>>; // number
type FooParams = InferParameters<typeof foo>; // [string, number]
```

For custom type guards (`value is T`) and assertion functions (`asserts value is T`), use `typescript-fix`.

## Nested Conditions

```typescript
type TypeName<T> = T extends string
  ? "string"
  : T extends number
    ? "number"
    : T extends boolean
      ? "boolean"
      : T extends undefined
        ? "undefined"
        : T extends Function
          ? "function"
          : "object";
```

## Path Building

```typescript
type Path<T> = T extends object
  ? {
      [K in keyof T]: K extends string ? `${K}` | `${K}.${Path<T[K]>}` : never;
    }[keyof T]
  : never;

interface Config {
  server: { host: string; port: number };
  database: { url: string };
}

type ConfigPath = Path<Config>;
// "server" | "database" | "server.host" | "server.port" | "database.url"
```

## Type Testing

```typescript
// True only when T and U are identical. Plain `T extends U` lets `any` pass.
type AssertEqual<T, U> =
  (<G>() => G extends T ? 1 : 2) extends (<G>() => G extends U ? 1 : 2) ? true : false;

type Expect<T extends true> = T;
type Not<T extends boolean> = T extends true ? false : true;

type Test1 = Expect<AssertEqual<string, string>>;
type Test2 = Expect<Not<AssertEqual<string, number>>>;
type Test3 = Expect<Not<AssertEqual<string | number, string>>>;

// @ts-expect-error Expect only accepts `true`
type ShouldError = Expect<AssertEqual<string, number>>;
// @ts-expect-error `any` is not `string`
type AnyIsNotString = Expect<AssertEqual<any, string>>;
```
