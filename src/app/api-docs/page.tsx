import Link from "next/link";
import { z } from "zod";

import { ApiReference } from "@/components/api/api-reference";
import { outsideServices, serverActions } from "@/lib/api/contracts";
import { schemaFields, tidySchema, type JsonSchema } from "@/lib/api/json-schema";

export const metadata = { title: "API · Comic Collection" };

function Fields({ schema, label }: { schema: z.ZodType; label: string }) {
  const fields = schemaFields(tidySchema(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" })) as JsonSchema);
  return (
    <table className="mt-2 w-full text-left text-small">
      <caption className="sr-only">{label}</caption>
      <thead className="caption">
        <tr className="border-b border-border">
          <th scope="col" className="py-2 pr-4">
            Field
          </th>
          <th scope="col" className="py-2 pr-4">
            Type
          </th>
          <th scope="col" className="py-2">
            About
          </th>
        </tr>
      </thead>
      <tbody>
        {fields.map((field) => (
          <tr key={field.name} className="border-b border-border align-top">
            <td className="py-2 pr-4 font-mono font-semibold whitespace-nowrap">
              {field.name}
              {!field.required && <span className="ml-1 font-sans font-normal text-muted">(optional)</span>}
            </td>
            <td className="py-2 pr-4 font-mono">{field.type}</td>
            <td className="py-2">
              {field.description?.replace(/`/g, "")}
              {field.example && <span className="mt-1 block font-mono text-caption text-muted">Example: {field.example}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ApiDocsPage() {
  return (
    <div className="max-w-[1100px] px-12 pt-8 pb-16">
      <section aria-labelledby="api-title">
        <h1 id="api-title" className="font-display text-display font-semibold">
          API
        </h1>
        <p className="mt-2 max-w-[720px] text-muted">
          What the app offers, what each part expects and returns, and the outside services it relies on. It&apos;s generated from the same definitions the app
          uses to check its input, so it can&apos;t fall out of date.
        </p>
        <p className="mt-3 text-small">
          <Link href="/api/openapi.json" className="underline underline-offset-3">
            OpenAPI document
          </Link>{" "}
          <span className="text-muted">(OpenAPI 3.1, for tools such as Postman or code generators)</span>
        </p>
      </section>

      <section aria-labelledby="routes" className="mt-10">
        <h2 id="routes" className="font-display text-h2 font-semibold">
          Routes
        </h2>
        <p className="mt-1 text-small text-muted">Addresses you can call over HTTP. Try them here, or from any HTTP client.</p>
      </section>
      <div className="mt-4 overflow-hidden rounded-control border border-border">
        <ApiReference url="/api/openapi.json" />
      </div>

      <section aria-labelledby="actions" className="mt-12">
        <h2 id="actions" className="font-display text-h2 font-semibold">
          Server Actions
        </h2>
        <p className="mt-1 max-w-[720px] text-small text-muted">
          How the app saves changes. Pages call these directly; they aren&apos;t addresses other programs can use. Each one checks its input against the schema
          below and rejects anything else.
        </p>
        <ul className="mt-4 flex flex-col gap-4">
          {serverActions.map((action) => (
            <li key={action.name} className="rounded-control border border-border bg-surface p-5">
              <h3 className="font-mono text-h3 font-semibold">{action.name}</h3>
              <p className="mt-1">{action.summary}</p>
              <p className="mt-1 text-small text-muted">Used by: {action.usedBy}</p>
              <h4 className="mt-5 caption">Input</h4>
              <Fields schema={action.input} label={`${action.name} input`} />
              <h4 className="mt-5 caption">Returns</h4>
              {action.returns ? (
                <Fields schema={action.returns} label={`${action.name} result`} />
              ) : (
                <p className="mt-2 text-small text-muted">Nothing. The pages update to show the change.</p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="services" className="mt-12">
        <h2 id="services" className="font-display text-h2 font-semibold">
          Outside services
        </h2>
        <p className="mt-1 text-small text-muted">What the app reaches beyond this computer, and when.</p>
        <table className="mt-4 w-full text-left text-small">
          <thead className="caption">
            <tr className="border-b border-border">
              <th scope="col" className="py-2 pr-4">
                Service
              </th>
              <th scope="col" className="py-2 pr-4">
                What for
              </th>
              <th scope="col" className="py-2">
                When
              </th>
            </tr>
          </thead>
          <tbody>
            {outsideServices.map((service) => (
              <tr key={service.name} className="border-b border-border align-top">
                <td className="py-3 pr-4 font-semibold">
                  <a href={service.url} className="underline underline-offset-3">
                    {service.name}
                  </a>
                </td>
                <td className="py-3 pr-4">{service.use.replace(/`/g, "")}</td>
                <td className="py-3 text-muted">{service.when}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
