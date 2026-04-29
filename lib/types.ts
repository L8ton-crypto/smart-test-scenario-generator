export type ComponentType =
  | "button"
  | "input"
  | "textarea"
  | "select"
  | "checkbox"
  | "radio"
  | "form"
  | "table"
  | "modal"
  | "navigation"
  | "tabs"
  | "accordion"
  | "card"
  | "list"
  | "chart"
  | "datepicker"
  | "fileupload"
  | "search"
  | "pagination"
  | "toast"
  | "custom";

export type Behavior =
  | "click"
  | "submit"
  | "validation"
  | "async-load"
  | "error-state"
  | "empty-state"
  | "loading-state"
  | "filter"
  | "sort"
  | "paginate"
  | "select-row"
  | "open-close"
  | "drag-drop"
  | "keyboard-nav"
  | "touch-gesture"
  | "auth-required"
  | "rate-limited"
  | "destructive"
  | "undo-able"
  | "responsive";

export interface ComponentSpec {
  id: string;
  name: string;
  type: ComponentType;
  behaviors: Behavior[];
  notes?: string;
}

export type OutputFormat = "given-when-then" | "gherkin" | "playwright" | "checklist";

export interface Scenario {
  id: string;
  category: "happy-path" | "edge-case" | "error" | "accessibility" | "responsive" | "security";
  componentId: string;
  componentName: string;
  title: string;
  steps: string[];
  expected: string;
}

export interface SavedScenarioSet {
  id: string;
  name: string;
  components: ComponentSpec[];
  output: { scenarios: Scenario[] };
  created_at: string;
}
