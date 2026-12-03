import Link from "next/link";
import spec from "../../../public/openapi.json";

// Day 21: in-app API reference. Renders straight from
// public/openapi.json, so the page and the downloadable spec can
// never drift apart. The spec is the source of truth; this page
// only lays it out in the app's navy/mint theme.

export const metadata = {
  // Day 25: short title — the root layout adds the site name.
  title: "API Documentation",
  description:
    "REST API reference for the HealthCare Appointment App: doctors, appointments, registration, profile and avatars.",
};

const METHOD_STYLES = {
  get: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  post: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  patch: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  delete: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
};

const TAG_ORDER = ["Doctors", "Appointments", "Auth", "Profile"];

function resolveRef(ref) {
  // "#/components/schemas/Doctor" -> the schema object itself.
  const parts = ref.replace(/^#\//, "").split("/");
  return parts.reduce((node, key) => node?.[key], spec);
}

function schemaLabel(schema) {
  if (!schema) return "";
  if (schema.$ref) return schemaLabel(resolveRef(schema.$ref));
  if (schema.type === "array") return `${schemaLabel(schema.items)}[]`;
  if (schema.enum) return schema.enum.join(" | ");
  return schema.type || "";
}

function exampleOf(schema) {
  if (!schema) return null;
  if (schema.$ref) return exampleOf(resolveRef(schema.$ref));
  if (schema.example !== undefined) return schema.example;
  if (schema.type === "object" && schema.properties) {
    const out = {};
    for (const [key, prop] of Object.entries(schema.properties)) {
      const value = exampleOf(prop);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  if (schema.type === "array") return schema.items ? [exampleOf(schema.items)] : [];
  return undefined;
}

function CodeBlock({ code }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-navy-950 p-4 text-xs leading-relaxed text-slate-100 dark:bg-black/40">
      <code>{code}</code>
    </pre>
  );
}

function EndpointCard({ method, path, operation }) {
  const params = operation.parameters || [];
  const requestBody =
    operation.requestBody?.content?.["application/json"]?.schema ||
    operation.requestBody?.content?.["multipart/form-data"]?.schema;
  const bodyExample = operation.requestBody?.content?.["application/json"]?.example;
  const responses = Object.entries(operation.responses || {});
  const requiresAuth = Boolean(operation.security?.length);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-navy-800">
      <div className="border-b border-slate-100 px-5 py-4 dark:border-white/5">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${METHOD_STYLES[method] || ""}`}
          >
            {method}
          </span>
          <code className="text-sm font-semibold text-slate-900 dark:text-white">
            {path}
          </code>
          {requiresAuth && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
              Signed in
            </span>
          )}
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
          {operation.summary}
        </h3>
        {operation.description && (
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {operation.description}
          </p>
        )}
      </div>

      <div className="space-y-5 px-5 py-5">
        {params.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Parameters
            </h4>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Name</th>
                    <th className="py-2 pr-3 font-medium">In</th>
                    <th className="py-2 pr-3 font-medium">Type</th>
                    <th className="py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {params.map((param) => (
                    <tr
                      key={`${param.in}-${param.name}`}
                      className="border-b border-slate-100 align-top text-slate-700 dark:border-white/5 dark:text-slate-300"
                    >
                      <td className="py-2 pr-3 font-mono text-xs font-semibold text-slate-900 dark:text-white">
                        {param.name}
                        {param.required && <span className="text-rose-500"> *</span>}
                      </td>
                      <td className="py-2 pr-3 text-xs">{param.in}</td>
                      <td className="py-2 pr-3 font-mono text-xs">
                        {schemaLabel(param.schema)}
                      </td>
                      <td className="py-2 text-xs leading-relaxed">
                        {param.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {requestBody && (
          <section>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Request body
            </h4>
            {bodyExample ? (
              <div className="mt-2">
                <CodeBlock code={JSON.stringify(bodyExample, null, 2)} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {requestBody.description || "multipart/form-data"}
              </p>
            )}
            {requestBody.properties && (
              <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {Object.entries(requestBody.properties).map(([name, prop]) => (
                  <li key={name} className="flex flex-wrap gap-x-2">
                    <code className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {name}
                      {(requestBody.required || []).includes(name) && (
                        <span className="text-rose-500"> *</span>
                      )}
                    </code>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      {schemaLabel(prop)}
                    </span>
                    {prop.description && (
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        — {prop.description}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Responses
          </h4>
          <ul className="mt-2 space-y-2">
            {responses.map(([status, response]) => {
              const schema =
                response.content?.["application/json"]?.schema;
              const example =
                response.content?.["application/json"]?.example ??
                exampleOf(schema);
              return (
                <li key={status}>
                  <details className="group rounded-lg border border-slate-200 dark:border-white/10">
                    <summary className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                      <span
                        className={`font-mono text-xs font-bold ${
                          status.startsWith("2")
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {status}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">
                        {response.description}
                      </span>
                    </summary>
                    {example !== undefined && (
                      <div className="border-t border-slate-100 px-3 py-3 dark:border-white/5">
                        <CodeBlock code={JSON.stringify(example, null, 2)} />
                      </div>
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </article>
  );
}

export default function ApiDocsPage() {
  const grouped = TAG_ORDER.map((tag) => ({
    tag,
    description: spec.tags?.find((t) => t.name === tag)?.description,
    endpoints: Object.entries(spec.paths || {}).flatMap(([path, methods]) =>
      Object.entries(methods)
        .filter(([, op]) => op.tags?.includes(tag))
        .map(([method, op]) => ({ method, path, operation: op }))
    ),
  })).filter((group) => group.endpoints.length > 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wider text-mint-600 dark:text-mint-400">
        Developer reference
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
        API Documentation
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
        {spec.info.description}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href="/openapi.json"
          download
          className="rounded-full bg-mint-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-mint-700 dark:bg-mint-500 dark:text-navy-950 dark:hover:bg-mint-400"
        >
          Download OpenAPI spec (JSON)
        </a>
        <Link
          href="/doctors"
          className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-mint-600 hover:text-mint-600 dark:border-white/20 dark:text-slate-200 dark:hover:border-mint-400 dark:hover:text-mint-300"
        >
          Browse doctors
        </Link>
      </div>

      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-navy-800">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Authentication
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          There are no API keys. Sign in through the app&apos;s login page and
          the browser sends the NextAuth session cookie with every request.
          Endpoints marked{" "}
          <span className="font-medium text-slate-800 dark:text-slate-200">
            Signed in
          </span>{" "}
          return <code className="font-mono text-xs">401</code> without it.
          All errors share one shape:{" "}
          <code className="font-mono text-xs">
            {`{ "error": "message", "details": [{ "field", "message" }] }`}
          </code>
          . Validation errors (400) always include{" "}
          <code className="font-mono text-xs">details</code> so a form can
          highlight every bad field at once.
        </p>
      </section>

      {grouped.map((group) => (
        <section key={group.tag} className="mt-12">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {group.tag}
          </h2>
          {group.description && (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {group.description}
            </p>
          )}
          <div className="mt-5 space-y-6">
            {group.endpoints.map(({ method, path, operation }) => (
              <EndpointCard
                key={`${method} ${path}`}
                method={method}
                path={path}
                operation={operation}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
