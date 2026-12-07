
# StudySync Spec

Students organize courses and assignments, and import assignments from Canvas.

## Stack
- Node.js with Express.
- MongoDB through Mongoose.
- Controllers: authController, courseController, assignmentController.
- Jest tests in tests/.

## Architecture Rules
- Layered client-server architecture:
  Browser UI -> Controllers -> Services -> Data Access Layer (Mongoose) -> MongoDB.
- AssignmentController only coordinates requests.
- AssignmentService handles validation and ownership checks.
- Ownership must be checked on the server for every read and write.
- All Canvas calls must go through one CanvasClient interface.
- Today, only FakeCanvasClient exists.

## Nonfunctional Requirements
- NFR-04: Another user's records must never be readable or changeable.
- NFR-06: Invalid fields must show actionable errors and preserve what the user typed.
- NFR-07: Canvas imports must report what was imported and what failed.

## Slice 1: Manage Assignments (UC-03, FR-09 to FR-14)

UI: AssignmentPage with Add, Edit, Delete, and Complete toggle.

Acceptance Criteria:

- AC-M1: Given a title and one of the student's courses, with or without a due date, when they save, then the assignment appears under that course.
- AC-M2: Given no title or no course, then the form identifies the missing field and preserves what was typed.
- AC-M3: Given the student marks an assignment complete, when the page reloads, then it is still complete.
- AC-M4: Given another student's assignment ID, when a student tries to edit or delete it, then the request returns 403 or 404 and nothing changes.
- AC-M5: Given a course with assignments is deleted, then all assignments associated with that course are also deleted.

## Slice 2: Import from Canvas (UC-04, FR-16 to FR-18)

UI: Import from Canvas button and results summary.

Acceptance Criteria:

- AC-C1: Given the fake Canvas returns 2 courses with 5 assignments, when the student imports, then they appear under the student's account only.
- AC-C2: Given the import finishes, then a summary shows how many courses and assignments were imported.
- AC-C3: Given the fake Canvas returns an authorization error, then a clear message is shown and nothing is imported.
- AC-C4: Given one bad assignment in the Canvas data, then the remaining records import and the summary names the assignment that failed.
- AC-C5: Given a Canvas assignment that was already imported, when the student imports again, then the duplicate is not created and the summary reports that it was skipped.

## Testing Conventions
- Name each test with its acceptance criterion ID.
- Use Arrange, Act, Assert sections in tests.
- Do not change a test simply to make it pass.
- If this specification does not answer a question, ask before making assumptions.
- Preserve existing functionality and existing passing tests.
