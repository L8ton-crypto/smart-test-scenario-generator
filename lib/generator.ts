import type { Behavior, ComponentSpec, ComponentType, OutputFormat, Scenario } from "./types";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

interface Rule {
  match: (c: ComponentSpec) => boolean;
  build: (c: ComponentSpec) => Omit<Scenario, "id" | "componentId" | "componentName">[];
}

const happyByType: Partial<Record<ComponentType, (c: ComponentSpec) => Omit<Scenario, "id" | "componentId" | "componentName">>> = {
  button: (c) => ({
    category: "happy-path",
    title: `${c.name} triggers its primary action`,
    steps: [`Render the page containing ${c.name}`, `Click ${c.name}`],
    expected: `The expected action is triggered exactly once and any related UI updates within 500ms`,
  }),
  input: (c) => ({
    category: "happy-path",
    title: `${c.name} accepts valid input`,
    steps: [`Focus ${c.name}`, `Type a valid value`, `Blur the field`],
    expected: `The value is preserved, no validation error is shown, and any dependent state updates`,
  }),
  textarea: (c) => ({
    category: "happy-path",
    title: `${c.name} accepts multiline input`,
    steps: [`Focus ${c.name}`, `Type a multiline value with at least 200 characters`, `Blur the field`],
    expected: `The full text is preserved with line breaks, and the field grows or scrolls correctly`,
  }),
  select: (c) => ({
    category: "happy-path",
    title: `${c.name} selects an option`,
    steps: [`Open ${c.name}`, `Pick a non-default option`, `Confirm or close the menu`],
    expected: `The selected option is shown as the active value and any dependent UI reacts`,
  }),
  checkbox: (c) => ({
    category: "happy-path",
    title: `${c.name} toggles between checked and unchecked`,
    steps: [`Click ${c.name} to check it`, `Click ${c.name} again to uncheck`],
    expected: `Visual state and underlying value flip on each click, with no flicker`,
  }),
  radio: (c) => ({
    category: "happy-path",
    title: `${c.name} selects one option from the group`,
    steps: [`Click an option in ${c.name}`, `Click a different option`],
    expected: `Only the most recently clicked option is selected, others are deselected`,
  }),
  form: (c) => ({
    category: "happy-path",
    title: `${c.name} submits with valid data`,
    steps: [`Fill every required field with valid data`, `Click submit`],
    expected: `The form posts to the correct endpoint, shows a success state, and clears or redirects per spec`,
  }),
  table: (c) => ({
    category: "happy-path",
    title: `${c.name} renders a populated dataset`,
    steps: [`Load the page with at least 25 rows of data`],
    expected: `Headers, rows, and cells render correctly, with stable column widths and no layout shift`,
  }),
  modal: (c) => ({
    category: "happy-path",
    title: `${c.name} opens and closes`,
    steps: [`Trigger ${c.name} to open`, `Close it via close button, escape key, and backdrop click`],
    expected: `Modal opens with focus trap, closes via all three methods, and restores focus to the trigger`,
  }),
  navigation: (c) => ({
    category: "happy-path",
    title: `${c.name} routes between top-level destinations`,
    steps: [`Click each top-level link in ${c.name}`],
    expected: `Each click navigates to the correct route and the active link is highlighted`,
  }),
  tabs: (c) => ({
    category: "happy-path",
    title: `${c.name} switches panels`,
    steps: [`Click each tab in ${c.name}`],
    expected: `Only the matching panel is shown, ARIA attributes update, and focus moves correctly`,
  }),
  accordion: (c) => ({
    category: "happy-path",
    title: `${c.name} expands and collapses sections`,
    steps: [`Click each section header in ${c.name}`],
    expected: `Sections expand and collapse, ARIA expanded state updates, and at least the spec'd default is open on load`,
  }),
  card: (c) => ({
    category: "happy-path",
    title: `${c.name} renders all expected fields`,
    steps: [`Render ${c.name} with realistic data`],
    expected: `Title, body, image, and CTAs all render, links resolve, and image has alt text`,
  }),
  list: (c) => ({
    category: "happy-path",
    title: `${c.name} renders items in expected order`,
    steps: [`Render ${c.name} with ten items`],
    expected: `Items render in the documented order, keys are stable, and there are no duplicate DOM nodes`,
  }),
  chart: (c) => ({
    category: "happy-path",
    title: `${c.name} renders a chart from data`,
    steps: [`Load the page with a representative dataset`],
    expected: `Chart renders, legend matches series, axes are labelled, and tooltips show on hover or focus`,
  }),
  datepicker: (c) => ({
    category: "happy-path",
    title: `${c.name} selects a date`,
    steps: [`Open ${c.name}`, `Pick a date in the current month`],
    expected: `The picked date populates the input in the documented format and the picker closes`,
  }),
  fileupload: (c) => ({
    category: "happy-path",
    title: `${c.name} accepts an allowed file`,
    steps: [`Select or drop a file matching the allowed type and under the size limit`],
    expected: `File is accepted, preview or filename is shown, and upload state advances`,
  }),
  search: (c) => ({
    category: "happy-path",
    title: `${c.name} returns matching results`,
    steps: [`Type a known query into ${c.name}`, `Wait for results`],
    expected: `Matching results are shown, ranked by the documented relevance rule, within the spec'd debounce window`,
  }),
  pagination: (c) => ({
    category: "happy-path",
    title: `${c.name} navigates between pages`,
    steps: [`Click next, previous, and a numbered page in ${c.name}`],
    expected: `Each click loads the correct page of data and current page indicator updates`,
  }),
  toast: (c) => ({
    category: "happy-path",
    title: `${c.name} appears and dismisses on its own`,
    steps: [`Trigger an action that shows ${c.name}`, `Wait for the auto-dismiss timer`],
    expected: `Toast appears with the correct message and dismisses after the documented duration`,
  }),
  custom: (c) => ({
    category: "happy-path",
    title: `${c.name} performs its primary purpose`,
    steps: [`Use ${c.name} as documented`],
    expected: `Primary purpose is fulfilled and side effects match the spec`,
  }),
};

const edgeByType: Partial<Record<ComponentType, (c: ComponentSpec) => Omit<Scenario, "id" | "componentId" | "componentName">[]>> = {
  input: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles whitespace-only input`,
      steps: [`Enter only spaces or tabs`, `Blur the field`],
      expected: `Whitespace-only input is rejected or trimmed per spec, with a clear validation message`,
    },
    {
      category: "edge-case",
      title: `${c.name} handles very long input`,
      steps: [`Paste a string of 5000 characters`, `Blur the field`],
      expected: `Field truncates or rejects per spec, no layout breakage, no app freeze`,
    },
  ],
  textarea: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles paste of mixed line endings`,
      steps: [`Paste text containing both LF and CRLF line endings`],
      expected: `Line endings are normalised before submit, content is preserved`,
    },
  ],
  select: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles an empty option set`,
      steps: [`Render ${c.name} with zero options`],
      expected: `An empty state is shown rather than a broken menu, no errors are thrown`,
    },
  ],
  table: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles a large dataset`,
      steps: [`Render ${c.name} with 5000 rows`],
      expected: `Rendering stays responsive via virtualisation or pagination, scrolling stays at 60fps`,
    },
    {
      category: "edge-case",
      title: `${c.name} handles a row with missing fields`,
      steps: [`Render ${c.name} with at least one row containing nulls or missing keys`],
      expected: `Cells render fallback or empty placeholders, no exceptions are thrown`,
    },
  ],
  list: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles a single-item dataset`,
      steps: [`Render ${c.name} with one item`],
      expected: `Layout still looks correct, no orphan separators or empty grid columns`,
    },
  ],
  search: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles a query with no matches`,
      steps: [`Type a query that has no matches`],
      expected: `An empty state is shown with guidance, not a generic error`,
    },
  ],
  datepicker: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles dates at month and year boundaries`,
      steps: [`Pick the last day of one month, then navigate forward and pick the first day of the next`],
      expected: `Both dates are persisted correctly without off-by-one issues across timezones`,
    },
  ],
  fileupload: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles a zero-byte file`,
      steps: [`Upload a file of size zero`],
      expected: `File is rejected with a clear message, no crash`,
    },
  ],
  pagination: (c) => [
    {
      category: "edge-case",
      title: `${c.name} handles a single page of results`,
      steps: [`Render ${c.name} when there is only one page`],
      expected: `Pagination is hidden or disabled rather than offering broken next-page navigation`,
    },
  ],
};

const errorByType: Partial<Record<ComponentType, (c: ComponentSpec) => Omit<Scenario, "id" | "componentId" | "componentName">[]>> = {
  form: (c) => [
    {
      category: "error",
      title: `${c.name} surfaces server-side errors`,
      steps: [`Submit ${c.name} with a payload the server will reject`, `Wait for the response`],
      expected: `Server error is shown inline near the relevant field or in a banner, the submit button is re-enabled`,
    },
    {
      category: "error",
      title: `${c.name} blocks submit when required fields are empty`,
      steps: [`Leave at least one required field empty`, `Click submit`],
      expected: `Submit is blocked, focus moves to the first invalid field, and a clear message is shown`,
    },
  ],
  search: (c) => [
    {
      category: "error",
      title: `${c.name} handles a backend failure`,
      steps: [`Type a query while the backend is unavailable`],
      expected: `An error state is shown with a retry option, previous results are not silently overwritten with stale data`,
    },
  ],
  fileupload: (c) => [
    {
      category: "error",
      title: `${c.name} rejects oversize files`,
      steps: [`Try to upload a file larger than the spec'd limit`],
      expected: `File is rejected before upload begins with a message naming the limit`,
    },
  ],
  table: (c) => [
    {
      category: "error",
      title: `${c.name} shows an empty state when data is missing`,
      steps: [`Render ${c.name} with zero rows`],
      expected: `An empty state with guidance is shown, not a stretched header row`,
    },
  ],
  custom: (c) => [
    {
      category: "error",
      title: `${c.name} handles unexpected runtime errors`,
      steps: [`Force an error in the component path`],
      expected: `Component shows a contained fallback rather than crashing the page`,
    },
  ],
};

const behaviorRules: Record<Behavior, (c: ComponentSpec) => Omit<Scenario, "id" | "componentId" | "componentName">[]> = {
  click: (c) => [
    {
      category: "edge-case",
      title: `${c.name} ignores rapid double clicks`,
      steps: [`Click ${c.name} twice within 100ms`],
      expected: `The action runs at most once, no duplicate API calls`,
    },
  ],
  submit: (c) => [
    {
      category: "edge-case",
      title: `${c.name} prevents double submission`,
      steps: [`Click submit twice in quick succession`],
      expected: `Only a single submission goes through, the button is disabled while the request is in flight`,
    },
  ],
  validation: (c) => [
    {
      category: "edge-case",
      title: `${c.name} validates on blur and on submit`,
      steps: [`Enter an invalid value`, `Blur the field`, `Try to submit`],
      expected: `The same validation message appears in both flows and is associated with the field via aria-describedby`,
    },
  ],
  "async-load": (c) => [
    {
      category: "edge-case",
      title: `${c.name} cancels stale async results`,
      steps: [`Trigger ${c.name} to load`, `Trigger it again with a different input before the first finishes`],
      expected: `Only the most recent result is shown, the stale response is discarded`,
    },
  ],
  "error-state": (c) => [
    {
      category: "error",
      title: `${c.name} renders a clear error state`,
      steps: [`Force the underlying call to fail`],
      expected: `Error state shows a human-readable message and a recovery action`,
    },
  ],
  "empty-state": (c) => [
    {
      category: "edge-case",
      title: `${c.name} renders an empty state`,
      steps: [`Render ${c.name} with no data`],
      expected: `Empty state explains why and offers a next action`,
    },
  ],
  "loading-state": (c) => [
    {
      category: "edge-case",
      title: `${c.name} shows a loading indicator within 100ms`,
      steps: [`Trigger the load`],
      expected: `Loading indicator appears within 100ms and is announced to screen readers via aria-live`,
    },
  ],
  filter: (c) => [
    {
      category: "edge-case",
      title: `${c.name} resets filters cleanly`,
      steps: [`Apply two filters`, `Click clear`],
      expected: `All filters reset and the dataset returns to its unfiltered state`,
    },
  ],
  sort: (c) => [
    {
      category: "edge-case",
      title: `${c.name} sorts ascending and descending`,
      steps: [`Click a sortable column header twice`],
      expected: `First click sorts ascending, second click sorts descending, sort indicator reflects state`,
    },
  ],
  paginate: (c) => [
    {
      category: "edge-case",
      title: `${c.name} retains state across pages`,
      steps: [`Apply a filter`, `Move to page 2`, `Move back to page 1`],
      expected: `Filter is preserved across paging, page indicator is correct`,
    },
  ],
  "select-row": (c) => [
    {
      category: "edge-case",
      title: `${c.name} supports select-all and clear-all`,
      steps: [`Click the header checkbox`, `Click again to clear`],
      expected: `All visible rows toggle together, count of selected rows is shown`,
    },
  ],
  "open-close": (c) => [
    {
      category: "accessibility",
      title: `${c.name} traps and restores focus`,
      steps: [`Open ${c.name}`, `Tab through it`, `Close it`],
      expected: `Focus is trapped while open and returns to the trigger when closed`,
    },
  ],
  "drag-drop": (c) => [
    {
      category: "edge-case",
      title: `${c.name} cancels a drag on escape`,
      steps: [`Start dragging an item`, `Press escape`],
      expected: `Drag is cancelled, the item returns to its original position`,
    },
  ],
  "keyboard-nav": (c) => [
    {
      category: "accessibility",
      title: `${c.name} is fully keyboard navigable`,
      steps: [`Use only Tab, Shift-Tab, arrow keys, Enter, and Space to operate ${c.name}`],
      expected: `Every interactive element can be reached and activated without a mouse`,
    },
  ],
  "touch-gesture": (c) => [
    {
      category: "responsive",
      title: `${c.name} responds to touch gestures`,
      steps: [`On a touch device, perform the supported gestures`],
      expected: `Each gesture triggers the documented behaviour, with no accidental scroll`,
    },
  ],
  "auth-required": (c) => [
    {
      category: "security",
      title: `${c.name} blocks unauthenticated access`,
      steps: [`Try to use ${c.name} without a session`],
      expected: `User is redirected to login or shown an unauthenticated state, no data is leaked`,
    },
  ],
  "rate-limited": (c) => [
    {
      category: "edge-case",
      title: `${c.name} surfaces rate-limit errors`,
      steps: [`Trigger ${c.name} past its rate limit`],
      expected: `User sees a clear rate-limit message with the retry-after duration`,
    },
  ],
  destructive: (c) => [
    {
      category: "edge-case",
      title: `${c.name} requires confirmation before destroying data`,
      steps: [`Trigger ${c.name}`],
      expected: `A confirmation step is required, default focus is on cancel, no irreversible action runs without confirmation`,
    },
  ],
  "undo-able": (c) => [
    {
      category: "edge-case",
      title: `${c.name} can be undone within the documented window`,
      steps: [`Perform the action`, `Click undo within the window`],
      expected: `The action is reversed cleanly, no orphan side effects remain`,
    },
  ],
  responsive: (c) => [
    {
      category: "responsive",
      title: `${c.name} adapts to a 360px viewport`,
      steps: [`Render ${c.name} at 360px wide`],
      expected: `No horizontal scroll, no overflow, all primary actions remain reachable`,
    },
  ],
};

const a11yRules: Rule[] = [
  {
    match: (c) => ["button", "input", "textarea", "select", "checkbox", "radio", "form", "search", "datepicker", "fileupload"].includes(c.type),
    build: (c) => [
      {
        category: "accessibility",
        title: `${c.name} has an accessible name`,
        steps: [`Inspect ${c.name} with screen reader and accessibility tree`],
        expected: `${c.name} exposes a non-empty accessible name via label, aria-label, or aria-labelledby`,
      },
    ],
  },
  {
    match: (c) => ["form", "input", "textarea", "select"].includes(c.type),
    build: (c) => [
      {
        category: "accessibility",
        title: `${c.name} associates errors via aria-describedby`,
        steps: [`Trigger a validation error on ${c.name}`, `Inspect the accessibility tree`],
        expected: `Error message id is referenced by aria-describedby, aria-invalid is true while invalid`,
      },
    ],
  },
];

export function generateScenarios(components: ComponentSpec[]): Scenario[] {
  const out: Scenario[] = [];
  const push = (c: ComponentSpec, parts: Omit<Scenario, "id" | "componentId" | "componentName">[]) => {
    parts.forEach((p) => {
      out.push({ id: uid(), componentId: c.id, componentName: c.name, ...p });
    });
  };

  for (const c of components) {
    const happyMaker = happyByType[c.type];
    if (happyMaker) push(c, [happyMaker(c)]);

    const edgeMaker = edgeByType[c.type];
    if (edgeMaker) push(c, edgeMaker(c));

    const errorMaker = errorByType[c.type];
    if (errorMaker) push(c, errorMaker(c));

    const seenTitles = new Set(out.filter(s => s.componentId === c.id).map(s => s.title));
    for (const b of c.behaviors) {
      const rule = behaviorRules[b];
      if (!rule) continue;
      for (const part of rule(c)) {
        if (seenTitles.has(part.title)) continue;
        seenTitles.add(part.title);
        push(c, [part]);
      }
    }

    for (const r of a11yRules) {
      if (r.match(c)) push(c, r.build(c));
    }

    push(c, [
      {
        category: "responsive",
        title: `${c.name} renders correctly at 360, 768, and 1280px`,
        steps: [`Render ${c.name} at 360px, 768px, and 1280px viewports`],
        expected: `Layout is intact at each width, no clipped or overflowing content, touch targets are at least 44px on small screens`,
      },
    ]);
  }

  return out;
}

function escapeYaml(s: string) {
  return s.replace(/"/g, '\\"');
}

export function formatOutput(scenarios: Scenario[], format: OutputFormat): string {
  if (format === "given-when-then") {
    return scenarios
      .map((s) => {
        const given = `Given the page is rendered with ${s.componentName}`;
        const when = s.steps.map((step, i) => (i === 0 ? `When ${step}` : `And ${step}`)).join("\n");
        const then = `Then ${s.expected}`;
        return `# ${s.title} [${s.category}]\n${given}\n${when}\n${then}`;
      })
      .join("\n\n");
  }

  if (format === "gherkin") {
    const byComponent = new Map<string, Scenario[]>();
    for (const s of scenarios) {
      if (!byComponent.has(s.componentName)) byComponent.set(s.componentName, []);
      byComponent.get(s.componentName)!.push(s);
    }
    const blocks: string[] = [];
    for (const [name, list] of byComponent) {
      blocks.push(
        `Feature: ${name}\n` +
          list
            .map((s) => {
              const tags = `  @${s.category}`;
              const given = `    Given the page is rendered with ${name}`;
              const whens = s.steps.map((step, i) => (i === 0 ? `    When ${step}` : `    And ${step}`)).join("\n");
              const then = `    Then ${s.expected}`;
              return `${tags}\n  Scenario: ${s.title}\n${given}\n${whens}\n${then}`;
            })
            .join("\n\n")
      );
    }
    return blocks.join("\n\n");
  }

  if (format === "playwright") {
    const lines: string[] = [`import { test, expect } from "@playwright/test";`, ""];
    const byComponent = new Map<string, Scenario[]>();
    for (const s of scenarios) {
      if (!byComponent.has(s.componentName)) byComponent.set(s.componentName, []);
      byComponent.get(s.componentName)!.push(s);
    }
    for (const [name, list] of byComponent) {
      lines.push(`test.describe("${escapeYaml(name)}", () => {`);
      for (const s of list) {
        lines.push(`  test("[${s.category}] ${escapeYaml(s.title)}", async ({ page }) => {`);
        lines.push(`    // Steps:`);
        s.steps.forEach((step) => lines.push(`    //   - ${step}`));
        lines.push(`    // Expected: ${s.expected}`);
        lines.push(`    await page.goto("/");`);
        lines.push(`    // TODO: implement steps`);
        lines.push(`    expect(true).toBe(true);`);
        lines.push(`  });`);
      }
      lines.push(`});`);
      lines.push("");
    }
    return lines.join("\n");
  }

  // checklist
  const byComponent = new Map<string, Scenario[]>();
  for (const s of scenarios) {
    if (!byComponent.has(s.componentName)) byComponent.set(s.componentName, []);
    byComponent.get(s.componentName)!.push(s);
  }
  const out: string[] = [];
  for (const [name, list] of byComponent) {
    out.push(`## ${name}`);
    for (const s of list) {
      out.push(`- [ ] [${s.category}] ${s.title} - ${s.expected}`);
    }
    out.push("");
  }
  return out.join("\n");
}
