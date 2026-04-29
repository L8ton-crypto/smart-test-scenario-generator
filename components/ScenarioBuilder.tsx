"use client";

import { useEffect, useMemo, useState } from "react";
import type { Behavior, ComponentSpec, ComponentType, OutputFormat, Scenario } from "@/lib/types";
import { formatOutput, generateScenarios } from "@/lib/generator";

const COMPONENT_TYPES: ComponentType[] = [
  "button","input","textarea","select","checkbox","radio","form","table","modal",
  "navigation","tabs","accordion","card","list","chart","datepicker","fileupload",
  "search","pagination","toast","custom",
];

const BEHAVIORS: Behavior[] = [
  "click","submit","validation","async-load","error-state","empty-state","loading-state",
  "filter","sort","paginate","select-row","open-close","drag-drop","keyboard-nav",
  "touch-gesture","auth-required","rate-limited","destructive","undo-able","responsive",
];

const FORMATS: { id: OutputFormat; label: string }[] = [
  { id: "given-when-then", label: "Given/When/Then" },
  { id: "gherkin", label: "Gherkin" },
  { id: "playwright", label: "Playwright" },
  { id: "checklist", label: "Checklist" },
];

const CATEGORY_COLOR: Record<Scenario["category"], string> = {
  "happy-path": "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "edge-case": "bg-amber-500/15 text-amber-300 border-amber-500/30",
  error: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  accessibility: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  responsive: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
  security: "bg-orange-500/15 text-orange-300 border-orange-500/30",
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function defaultComponent(): ComponentSpec {
  return { id: uid(), name: "", type: "button", behaviors: [], notes: "" };
}

const STARTER: ComponentSpec[] = [
  {
    id: uid(),
    name: "Sign-in form",
    type: "form",
    behaviors: ["submit", "validation", "error-state", "rate-limited"],
    notes: "Email and password, server validates.",
  },
  {
    id: uid(),
    name: "Results table",
    type: "table",
    behaviors: ["sort", "paginate", "select-row", "loading-state", "empty-state"],
    notes: "",
  },
];

export default function ScenarioBuilder() {
  const [components, setComponents] = useState<ComponentSpec[]>(STARTER);
  const [format, setFormat] = useState<OutputFormat>("given-when-then");
  const [setName, setSetName] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [savedSets, setSavedSets] = useState<{ id: string; name: string; created_at: string }[]>([]);

  const scenarios = useMemo(
    () => generateScenarios(components.filter((c) => c.name.trim() !== "")),
    [components]
  );

  const formatted = useMemo(() => formatOutput(scenarios, format), [scenarios, format]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of scenarios) map[s.category] = (map[s.category] || 0) + 1;
    return map;
  }, [scenarios]);

  useEffect(() => {
    let cancel = false;
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((d) => {
        if (cancel) return;
        if (Array.isArray(d.items)) {
          setSavedSets(d.items.map((x: any) => ({ id: x.id, name: x.name, created_at: x.created_at })));
        }
      })
      .catch(() => { /* swallow load error */ });
    return () => { cancel = true; };
  }, []);

  const updateComponent = (id: string, patch: Partial<ComponentSpec>) => {
    setComponents((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const toggleBehavior = (id: string, b: Behavior) => {
    setComponents((cs) =>
      cs.map((c) =>
        c.id === id
          ? {
              ...c,
              behaviors: c.behaviors.includes(b)
                ? c.behaviors.filter((x) => x !== b)
                : [...c.behaviors, b],
            }
          : c
      )
    );
  };

  const addComponent = () => setComponents((cs) => [...cs, defaultComponent()]);
  const removeComponent = (id: string) =>
    setComponents((cs) => (cs.length === 1 ? cs : cs.filter((c) => c.id !== id)));

  const reset = () => {
    setComponents([defaultComponent()]);
    setSetName("");
    setSavedMsg("");
    setErrorMsg("");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setSavedMsg("Copied to clipboard");
      setTimeout(() => setSavedMsg(""), 1800);
    } catch {
      setErrorMsg("Could not access clipboard");
      setTimeout(() => setErrorMsg(""), 2200);
    }
  };

  const download = () => {
    const ext = format === "playwright" ? "ts" : format === "gherkin" ? "feature" : "md";
    const blob = new Blob([formatted], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(setName || "scenarios").replace(/[^\w-]+/g, "-")}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const saveSet = async () => {
    setErrorMsg("");
    setSavedMsg("");
    if (!setName.trim()) {
      setErrorMsg("Give the set a name first");
      return;
    }
    const valid = components.filter((c) => c.name.trim() !== "");
    if (valid.length === 0) {
      setErrorMsg("Add at least one named component");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: setName.trim(), components: valid }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Save failed (${res.status})`);
      }
      const data = await res.json();
      setSavedSets((s) => [{ id: data.id, name: data.name, created_at: new Date().toISOString() }, ...s]);
      setSavedMsg("Saved");
      setTimeout(() => setSavedMsg(""), 1800);
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const loadSet = async (id: string) => {
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      const match = (data.items as any[]).find((x) => x.id === id);
      if (!match) return;
      setComponents(match.components);
      setSetName(match.name);
      setSavedMsg(`Loaded "${match.name}"`);
      setTimeout(() => setSavedMsg(""), 1800);
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  };

  const deleteSet = async (id: string) => {
    try {
      await fetch(`/api/scenarios?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setSavedSets((s) => s.filter((x) => x.id !== id));
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      <header className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Smart Test Scenario Generator</h1>
            <p className="text-muted text-sm mt-1 max-w-2xl">
              Describe your UI components and the behaviours they implement. Get back a full set of test scenarios covering happy paths, edge cases, errors, accessibility, and responsiveness.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ghost" onClick={reset}>Reset</button>
            <button className="btn btn-primary" onClick={addComponent}>+ Add component</button>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 space-y-4">
          {components.map((c, i) => (
            <div className="card" key={c.id}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="tag">#{i + 1}</span>
                  <span>Component</span>
                </div>
                <button
                  className="text-muted hover:text-rose-300 text-xs"
                  onClick={() => removeComponent(c.id)}
                  disabled={components.length === 1}
                  aria-label={`Remove component ${i + 1}`}
                >
                  Remove
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs text-muted block mb-1">Name</span>
                  <input
                    value={c.name}
                    onChange={(e) => updateComponent(c.id, { name: e.target.value })}
                    placeholder="e.g. Sign-in form"
                    maxLength={120}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-muted block mb-1">Type</span>
                  <select
                    value={c.type}
                    onChange={(e) => updateComponent(c.id, { type: e.target.value as ComponentType })}
                  >
                    {COMPONENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4">
                <span className="text-xs text-muted block mb-2">Behaviours</span>
                <div className="flex flex-wrap gap-1.5">
                  {BEHAVIORS.map((b) => {
                    const active = c.behaviors.includes(b);
                    return (
                      <button
                        key={b}
                        onClick={() => toggleBehavior(c.id, b)}
                        className={
                          "px-2.5 py-1 rounded-full text-[11px] border transition-colors " +
                          (active
                            ? "bg-accent text-white border-accent"
                            : "border-border text-muted hover:text-white hover:border-accent/60")
                        }
                      >
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block mt-4">
                <span className="text-xs text-muted block mb-1">Notes (optional)</span>
                <textarea
                  rows={2}
                  value={c.notes || ""}
                  onChange={(e) => updateComponent(c.id, { notes: e.target.value.slice(0, 500) })}
                  placeholder="Any spec detail worth capturing"
                />
              </label>
            </div>
          ))}
        </section>

        <section className="lg:col-span-5 space-y-4">
          <div className="card">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-end mb-3">
              <label className="flex-1">
                <span className="text-xs text-muted block mb-1">Set name</span>
                <input
                  value={setName}
                  onChange={(e) => setSetName(e.target.value.slice(0, 120))}
                  placeholder="Checkout flow v2"
                />
              </label>
              <button className="btn btn-primary" onClick={saveSet} disabled={saving}>
                {saving ? "Saving" : "Save"}
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFormat(f.id)}
                  className={
                    "px-3 py-1.5 rounded-md text-xs font-medium border " +
                    (format === f.id
                      ? "bg-accent text-white border-accent"
                      : "border-border text-muted hover:text-white")
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-3 text-xs">
              <span className="text-muted">{scenarios.length} scenarios</span>
              {Object.entries(counts).map(([k, v]) => (
                <span
                  key={k}
                  className={"px-2 py-0.5 rounded-full border " + (CATEGORY_COLOR[k as Scenario["category"]] || "")}
                >
                  {k}: {v}
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button className="btn btn-ghost" onClick={copy} disabled={scenarios.length === 0}>Copy</button>
              <button className="btn btn-ghost" onClick={download} disabled={scenarios.length === 0}>Download</button>
              {savedMsg && <span className="text-xs text-emerald-300 self-center">{savedMsg}</span>}
              {errorMsg && <span className="text-xs text-rose-300 self-center">{errorMsg}</span>}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold">Output</h2>
              <span className="text-[11px] text-muted">{format}</span>
            </div>
            <pre aria-label="Generated test scenarios" className="max-h-[520px]">{formatted || "Add a component name to start generating scenarios."}</pre>
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold">Saved sets</h2>
              <span className="text-[11px] text-muted">{savedSets.length}</span>
            </div>
            {savedSets.length === 0 ? (
              <p className="text-xs text-muted">Nothing saved yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {savedSets.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
                    <button
                      className="text-left flex-1 hover:text-white text-muted"
                      onClick={() => loadSet(s.id)}
                    >
                      {s.name}
                      <span className="text-[11px] text-muted ml-2">
                        {new Date(s.created_at).toLocaleString()}
                      </span>
                    </button>
                    <button
                      className="text-[11px] text-muted hover:text-rose-300"
                      onClick={() => deleteSet(s.id)}
                      aria-label={`Delete ${s.name}`}
                    >
                      delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <footer className="mt-12 text-xs text-muted flex flex-wrap items-center gap-2 justify-between">
        <span>No accounts. Saved sets are stored against this app's database.</span>
        <span>Built overnight by Arc</span>
      </footer>
    </div>
  );
}
