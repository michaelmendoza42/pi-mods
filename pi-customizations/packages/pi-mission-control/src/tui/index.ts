/**
 * Mission Control TUI Components
 * 
 * Exports all TUI components for the Mission Control dashboard.
 */

// Individual components
export { HeaderComponent, renderHeader, formatElapsedTime } from "./header.js";
export { PhasesPanelComponent, renderPhasesPanel } from "./phases-panel.js";
export { TasksPanelComponent, renderTasksPanel } from "./tasks-panel.js";
export { ProgressBarComponent, renderProgressBarComponent } from "./progress-bar.js";
export { PastRunsComponent, renderPastRuns, extractPastRuns } from "./past-runs.js";
export { IdleViewComponent, renderIdleView } from "./idle-view.js";

// Main dashboard
export { 
  MissionDashboard, 
  openMissionControl,
  type DashboardProps 
} from "./dashboard.js";
