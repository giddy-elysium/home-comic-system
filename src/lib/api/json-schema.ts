export type JsonSchema = { [key: string]: unknown };

export type SchemaField = { name: string; type: string; required: boolean; description?: string; example?: string };

export function tidySchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(tidySchema);
  if (!schema || typeof schema !== "object") return schema;
  const out: JsonSchema = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === "$schema" || key === "$id") continue;
    if (key === "maximum" && value === Number.MAX_SAFE_INTEGER) continue;
    if (key === "minimum" && value === Number.MIN_SAFE_INTEGER) continue;
    out[key] = tidySchema(value);
  }
  return out;
}

export function resolveRoot(schema: JsonSchema): JsonSchema {
  const ref = typeof schema.$ref === "string" ? schema.$ref.split("/").pop() : undefined;
  const defs = schema.$defs as Record<string, JsonSchema> | undefined;
  return ref && defs?.[ref] ? defs[ref] : schema;
}

export function typeLabel(schema: JsonSchema): string {
  if (Array.isArray(schema.enum)) return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  if (Array.isArray(schema.anyOf)) return (schema.anyOf as JsonSchema[]).map(typeLabel).join(" | ");
  if (schema.type === "array" && schema.items) return `${typeLabel(schema.items as JsonSchema)}[]`;
  return typeof schema.type === "string" ? schema.type : "any";
}

export function schemaFields(input: JsonSchema): SchemaField[] {
  const schema = resolveRoot(input);
  const example = (value: JsonSchema) => (Array.isArray(value.examples) ? JSON.stringify(value.examples[0]) : undefined);
  const description = (value: JsonSchema) => (typeof value.description === "string" ? value.description : undefined);

  if (schema.type === "object" && schema.properties) {
    const required = new Set((schema.required as string[] | undefined) ?? []);
    return Object.entries(schema.properties as Record<string, JsonSchema>).map(([name, value]) => ({
      name,
      type: typeLabel(value),
      required: required.has(name),
      description: description(value),
      example: example(value)
    }));
  }
  return [{ name: "(the value itself)", type: typeLabel(schema), required: true, description: description(schema), example: example(schema) }];
}
