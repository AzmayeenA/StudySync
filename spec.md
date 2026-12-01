# StudySync — Feature Specification

## UC-03: Manage Assignment

**Project:** StudySync  
**Feature ID:** UC-03  
**Status:** Draft  
**Source:** StudySync Software Requirements Specification (SRS)

## 1. Overview

StudySync is a web-based academic workload and assignment management system for college students. The Manage Assignment feature allows students to create, view, edit, and delete assignments, update completion status, and organize their academic workload.

## 2. User Story

As a student, I want to create, view, edit, and delete my assignments and update their completion status, so that I can organize my academic workload and keep track of the work I need to complete.

## 3. Scope

This feature covers:

- Creating assignments associated with courses.
- Viewing assignment details.
- Editing and deleting assignments owned by the logged-in student.
- Marking assignments complete or incomplete.
- Displaying assignment titles, associated courses, optional due dates, and completion status.
- Sorting assignments by due date.
- Setting and displaying assignment priority, as specified in the SRS.

Canvas course and assignment imports are handled separately by UC-04 — Import Canvas Data.

## 4. Preconditions

- The student is logged in.
- The student has access to the course associated with an assignment when creating or editing it.
- The requested assignment belongs to the student when the student attempts to modify or delete it.

## 5. Functional Requirements

The following requirements are based on the StudySync SRS.

| Requirement | Description |
|---|---|
| FR-09 | The system shall allow a student to create an assignment with a title and an associated course. A due date may be provided. |
| FR-10 | The system shall allow a student to edit or delete their own assignments. |
| FR-11 | The system shall allow a student to mark an assignment as complete or incomplete. |
| FR-12 | The system shall display an assignment's title, associated course, due date when provided, and completion status. |
| FR-13 | The system shall support sorting assignments by due date, placing assignments without due dates after assignments with due dates. |
| FR-14 | The system shall allow a student to set or change an assignment's visible priority value. |

## 6. Business Rules

### R1: Assignment title

Every assignment must have a title containing at least one non-whitespace character.

- A title such as `Biology Lab Report` is valid.
- An empty title is invalid.
- A title containing only spaces, tabs, or line breaks is invalid.
- A title containing meaningful text surrounded by whitespace may be accepted, provided the title is validated appropriately.

### R2: Course association

Every assignment must be associated with a course.

- An assignment with a selected course can proceed to validation and saving.
- An assignment without an associated course must be rejected.

### R3: Assignment ownership

A student may edit or delete only assignments they own.

- Authorized changes to the student's own assignments are allowed.
- Attempts to edit or delete another student's assignment must be rejected.
- Rejected operations must not modify another student's assignment.

### R4: Assignment display

StudySync must display an assignment's title, associated course, due date if provided, and completion status.

- When a due date exists, it must be displayed.
- When no due date exists, the assignment must still display its title, course, and completion status.
- An assignment must not require a due date merely to be displayed.

## 7. Acceptance Criteria

### UC03-AC1: Create an assignment

**Given** the student is logged in and has selected a course,

**When** the student creates an assignment titled `Biology Lab Report`,

**Then** the assignment is accepted and saved with the entered title and associated course.

**Traces to:** FR-09, R1, R2.

### UC03-AC2: Reject an invalid title

**Given** the student is logged in and is creating an assignment,

**When** the student submits an empty or whitespace-only title,

**Then** the assignment is rejected and a validation error is displayed.

**Traces to:** FR-09, R1.

### UC03-AC3: Prevent unauthorized deletion

**Given** Student B owns an assignment,

**When** Student A attempts to delete Student B's assignment,

**Then** StudySync rejects the operation and leaves the assignment unchanged.

**Traces to:** FR-05, FR-10, R3.

### UC03-AC4: Display assignment details

**Given** a student has an assignment with a title, course, due date, and completion status,

**When** the student views the assignment,

**Then** StudySync displays the title, course, due date, and completion status.

**Traces to:** FR-12, R4.

### UC03-AC5: Display an assignment without a due date

**Given** a student has an assignment with a title and associated course but no due date,

**When** the student views the assignment,

**Then** StudySync displays the title, course, and completion status without requiring a due date.

**Traces to:** FR-09, FR-12, R4.

## 8. Proposed Testable Functions

The following pure JavaScript function signatures are proposals for testing feature logic. They are not claims about existing implemented methods. Their names should be checked against the StudySync class diagram and implementation before use.

```text
validateAssignment(title, courseId) → { valid, errors }

canModifyAssignment(studentId, assignmentOwnerId) → boolean

updateAssignmentTitle(currentTitle, newTitle) → updated title or validation error

getAssignmentDisplayData(assignment) → title, course, optional due date, completion status
```

These functions should operate on their inputs and return results without directly accessing the browser, database, or persistent storage.

## 9. Boundary and Validation Test Cases

| Acceptance criterion | Input | Expected result |
|---|---|---|
| UC03-AC2 | `validateAssignment("Biology Lab Report", "course123")` | Title validation passes. |
| UC03-AC2 | `validateAssignment("", "course123")` | Validation fails because the title is empty. |
| UC03-AC2 | `validateAssignment("   ", "course123")` | Validation fails because the title contains only whitespace. |
| UC03-AC1 | `validateAssignment("Math Homework", "")` | Validation fails because the course is missing. |
| UC03-AC3 | Student A attempts to modify an assignment owned by Student B. | The operation is rejected. |
| UC03-AC4 | Assignment has a due date. | Title, course, due date, and completion status are displayed. |
| UC03-AC5 | Assignment has no due date. | Title, course, and completion status are displayed; no due date is required. |

`course123` is an illustrative course identifier. Tests should use a valid course identifier from the actual test setup.

## 10. Verification Notes and Open Decisions

The following details are not fully defined by the four business rules above and should not be treated as settled requirements without confirmation:

- The behavior when a student has no assignments.
- The ordering of assignments that share the same due date.
- The exact priority values and their ordering.
- Whether deleting an assignment requires confirmation.
- Whether assignment changes remain persisted after reloading the application.
- The exact validation error wording.
- Any maximum number of assignments or other assignment limits.

These items should be resolved against the complete SRS, class diagram, and project decisions before implementation or final acceptance testing.

## 11. Definition of Done

The Manage Assignment feature is ready for acceptance when:

- Assignments require a valid title and associated course.
- Students can only modify or delete their own assignments.
- Assignment details display correctly when a due date is present or absent.
- Completion status can be changed in both directions.
- Due-date sorting follows FR-13.
- Assignment priority behavior follows FR-14 once its allowed values are defined.
- Acceptance tests pass against the agreed requirements.
- The implementation and function names are consistent with the project's class diagram and design.

---

**End of specification**
