# StudySync

## Team Member

- Azmayeen Ameen

## Project Abstract

StudySync is a web-based academic workload and assignment management system designed for college students. The application will allow students to organize their courses and assignments, track due dates, estimate the amount of time needed to complete their work, set priority levels, and monitor assignment completion. StudySync will also provide a dashboard that summarizes upcoming and overdue assignments and uses a prioritization system to recommend which assignment the student should focus on next based on factors such as due date, estimated completion time, and priority level. The goal of StudySync is to provide college students with a simple and organized way to manage their academic workload and make better decisions about how to prioritize their time.

## Running StudySync

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Add your MongoDB connection string to `MONGODB_URI` (optional for the frontend preview).
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

### Frontend status

The first responsive frontend is in `public/`. It currently runs in **local demo mode**: demo account, course, and assignment data are stored in the browser's local storage. It is not yet connected to registration/login or MongoDB APIs. Do not use real passwords or sensitive data in demo mode. Backend authentication and API integration are the next development steps.


## Course Management (MongoDB Atlas)

Course management now uses the authenticated backend API rather than browser localStorage.

- `GET /api/courses` — list the signed-in student's courses
- `POST /api/courses` — create a course
- `PUT /api/courses/:id` — rename a course
- `DELETE /api/courses/:id` — delete a course

Every course is stored with the authenticated user's MongoDB ID. The API requires a JWT bearer token and only returns or modifies courses owned by that user.

### Important current limitation

Assignments are still demo data stored in this browser's localStorage. Assignment persistence and the relationship between saved assignments and MongoDB courses will be implemented in the next development step. Do not treat assignment data as backed up in Atlas yet.


## Assignment Management API

All assignment endpoints require a valid JWT in the `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/assignments` | List the signed-in user's assignments |
| POST | `/api/assignments` | Create an assignment |
| PUT | `/api/assignments/:id` | Update an owned assignment |
| DELETE | `/api/assignments/:id` | Delete an owned assignment |

Assignment fields:
- `title` (required, up to 150 characters)
- `description` (optional, up to 2,000 characters)
- `courseId` (required; must be a course owned by the signed-in user)
- `dueDate` (optional, `YYYY-MM-DD`)
- `priority` (`Low`, `Medium`, or `High`)
- `status` (`Pending`, `In Progress`, or `Completed`)

Assignments are stored in MongoDB and scoped to their owner. The API checks course ownership when creating or updating an assignment and checks assignment ownership for updates and deletions.


## Monthly Calendar View

The workspace includes a calendar page that displays assignments with due dates in a Monday-first monthly grid. Use the previous/next controls to change months, Today to return to the current month, and select a date to see its assignments. Calendar event colors indicate Pending, In Progress, and Completed status. Select Edit on a listed assignment to open the existing assignment editor, or use Add assignment to create an item pre-filled with the selected date. Assignments without due dates are not shown on the calendar. Calendar entries use the same MongoDB-backed assignment data as the dashboard and assignment list; no separate calendar storage is used.
