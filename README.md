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
