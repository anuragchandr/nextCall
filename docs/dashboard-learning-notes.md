# JobTrack Pro dashboard — learning notes

## What changed

- `app/dashboard/page.tsx` is the route entry point for `/dashboard`.
- `app/dashboard/dashboard-client.tsx` contains the interactive dashboard UI.
- `app/layout.tsx` now uses JobTrack Pro metadata instead of the default Create Next App title.

## Why split the route and the client UI?

Next.js App Router pages are Server Components by default. This route currently renders a Client Component because the dashboard has browser interactions: opening the mobile sidebar, searching applications, opening the add-application dialog, and updating the visible list. Keeping `page.tsx` small makes it easier to later load authenticated data on the server and pass it into the UI.

## React concepts in this implementation

- **Component:** `MetricCard`, `StatusBadge`, `PipelineLegend`, `Sidebar`, and `AddApplicationModal` each render a reusable part of the interface.
- **Props:** Components receive data such as `title`, `value`, `status`, or callbacks from their parent.
- **State:** `useState` holds the current search term, modal visibility, sidebar visibility, and preview application list.
- **Derived data:** `visibleApplications` is calculated from `applications` and `searchText`; it is not stored as separate state.
- **Event handling:** Form submission adds a preview application; search input filters the displayed rows.
- **Conditional rendering:** The modal appears only when `showAddModal` is true; the mobile navigation overlay appears only when the sidebar is open.
- **TypeScript unions:** `JobStatus` restricts statuses to `Applied`, `Interview`, `Offer`, or `Rejected`.
- **Responsive design:** Tailwind breakpoints such as `sm:`, `md:`, `lg:`, and `2xl:` adapt the layout to screen size.

## Important limitation

This is a UI prototype. The application rows, summary metrics, chart values, and upcoming events are illustrative data. The quick-add form only changes React state, so added rows disappear after refresh. Do not describe the dashboard as database-connected until the jobs API and MongoDB persistence are implemented.

## Interview explanation

> I split the dashboard into a route entry point and a client-side UI component. The client component is needed for interactions such as search, the add-application modal, and responsive navigation. I model application statuses with a TypeScript union to prevent invalid status values. The visible list is derived from the source state and search query, avoiding duplicated state that could become inconsistent. At this stage the dashboard uses clearly labelled sample data; the next step is to fetch user-scoped application data from a protected API and calculate summary metrics from the database.

## Next implementation steps

1. Define the `JobApplication` schema and status enum.
2. Build authenticated `GET /api/jobs` and `POST /api/jobs` routes.
3. Replace `initialApplications` with data returned by the API.
4. Derive summary counts from the user's saved applications.
5. Add loading, empty, and error states.
6. Add tests for filtering and status rendering.
