# RKF MGMT OS — rev 1.0.2

Project concept and ownership: Rafał Wysocki.

[Public demo](https://rafauwysocki.github.io/management-os-demo/)

Serve the repository root over HTTP or GitHub Pages. No build step, external API or paid services. The browser loads 27 fictional profiles from organization.json. The 150 topics are seeded on first use and saved locally under rkf-mgmt-os.v1.0.1. The previous version’s storage is left intact.

Use the profile menu to switch to Anna Borowska, accept R-125 and delegate to Ewa Maj. As Ewa, report a blocker and escalate it to Adam Brzeski. Open his My Day. Use Strategie i cele or Team Timeline to explore the weighted plan for Zakupy. Only linked work contributes to strategic progress. KPI values are separate. All sample weights, dates, roles, estimates and metrics are illustrative.

The Lena Wolska profile can reset the demo after confirmation. Export from FAQ first if needed. Profile switching is a simulation, with no identity verification, authorization boundary, shared database, server-side audit or integration with iTech. Do not enter real information.

Confidential mode is a UI-only demonstration. The public lists, reports and JSON export mask confidential item text. Explicit reveal is session-only and limited to the simulated requester/current owner/current blocker custodian; Action Plan collaborators can reveal their own actions. Hiding replaces the rendered content immediately. The raw fictional data is still stored in localStorage and can be inspected with developer tools; do not enter any real confidential information. Production authorization and data redaction must occur on the authenticated server.

Only the original requester/author can remove confidentiality. Reveal the item, select Remove confidentiality and explicitly confirm. This exposes the full item, its history and all Action Plan details to all demo profiles; the operation is logged with author and timestamp. Snapshots captured while confidential retain their masking.

Rev 1.0.2 deliberately keeps the 1.0.1 localStorage key so existing demo entries survive. Quick capture: self-owned tasks are accepted automatically and dates are optional; delegated tasks require an assignee and due date; Parking is unscheduled and excluded from active work, weighted goal progress and timelines. Authors and owners can activate parked items. Moving existing work to Parking is restricted when active actions, decision requests, escalation or dependent work exist.

Decision Request is an independent approval record attached to a topic. It has its own addressee, deadline, alternatives A–C, recommendation, estimated exposure, outcome and event trail. A returned request can be revised and sent again; parent task status does not change. Confidential requests use the same demo-only mask; the addressed decider may explicitly reveal that request, not the entire parent. Evidence links are optional HTTP(S) links rather than uploaded files.
