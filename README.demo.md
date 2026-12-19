# RKF MGMT OS — rev 1.0.5

Project concept and ownership: Rafał Wysocki.

[Public demo](https://rafauwysocki.github.io/management-os-demo/)

Serve the repository root over HTTP or GitHub Pages. No build step, external API or paid services. The browser loads 27 fictional profiles from organization.json. The 150 topics are seeded on first use and saved locally under rkf-mgmt-os.v1.0.1. The previous version’s storage is left intact.

Use the profile menu to switch to Anna Borowska, accept R-125 and delegate to Ewa Maj. As Ewa, report a blocker and escalate it to Adam Brzeski. Open his My Day. Use Strategie i cele or Team Timeline to explore the weighted plan for Zakupy. Only linked work contributes to strategic progress. KPI values are separate. All sample weights, dates, roles, estimates and metrics are illustrative.

The Lena Wolska profile can reset the demo after confirmation. Export from FAQ first if needed. Profile switching is a simulation, with no identity verification, authorization boundary, shared database, server-side audit or integration with iTech. Do not enter real information.

Confidential mode is a UI-only demonstration. The public lists, reports and JSON export mask confidential item text. Explicit reveal is session-only and limited to the simulated requester/current owner/current blocker custodian; Action Plan collaborators can reveal their own actions. Hiding replaces the rendered content immediately. The raw fictional data is still stored in localStorage and can be inspected with developer tools; do not enter any real confidential information. Production authorization and data redaction must occur on the authenticated server.

Only the original requester/author can remove confidentiality. Reveal the item, select Remove confidentiality and explicitly confirm. This exposes the full item, its history and all Action Plan details to all demo profiles; the operation is logged with author and timestamp. Snapshots captured while confidential retain their masking.

Rev 1.0.2 deliberately keeps the 1.0.1 localStorage key so existing demo entries survive. Quick capture: self-owned tasks are accepted automatically and dates are optional; delegated tasks require an assignee and due date; Parking is unscheduled and excluded from active work, weighted goal progress and timelines. Authors and owners can activate parked items. Moving existing work to Parking is restricted when active actions, decision requests, escalation or dependent work exist.

Decision Request is an independent approval record attached to a topic. It has its own addressee, deadline, alternatives A–C, recommendation, estimated exposure, outcome and event trail. A returned request can be revised and sent again; parent task status does not change. Confidential requests use the same demo-only mask; the addressed decider may explicitly reveal that request, not the entire parent. Evidence links are optional HTTP(S) links rather than uploaded files.

Rev 1.0.3: Management Review adds status counts by owning team, period acceptances vs closures, on-time completions with a recorded due date, and oldest open blocker age / estimated exposure by team. Drill-down uses the same register or snapshot and never reveals confidential titles or costs. Snapshot age and exposure use the saved snapshot date, not the current day. Period counts use the recorded acceptance and closure timestamps and the owning team in the selected dataset; they are not historical reassignment or status reconstructions. Parking remains outside active delivery metrics.

Team Timeline and the strategic roadmap include Export Gantt to PDF: a print-optimized A4 landscape document with repeated headers, complete filtered and sorted rows, role/owner/team, dates, status, progress and dependency signals. Choose Save as PDF in the browser print dialog. No third-party service or library is used; the 1.0.1 storage key is unchanged.

Rev 1.0.4: selecting one team in Management Review switches all four charts to the employee level (current owner in the selected dataset), with separate clickable TEAM TOTAL and COMPANY TOTAL rows. With all teams selected, detail stays at team level, the delivery timeline stays date-based, and COMPANY TOTAL is visible. Totals and details have separate count and cost scales; OTD is recomputed as a ratio of eligible completed items, blocker age uses the oldest, and only available estimates are summed. Current and snapshot company totals always use the full corresponding dataset, not the team filter.

Rev 1.0.5: Wymagania / Requirements opens the [IT Deployment Requirements document](docs/MGMT_OS_IT_Deployment_Requirements_DRAFT_rev_1.0.0.docx), draft rev 1.0.0, in Polish (downloadable Word). The localStorage key and all demo data are unchanged.
