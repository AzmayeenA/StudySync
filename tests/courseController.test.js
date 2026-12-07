jest.mock("../src/models/Course", () => ({
    create: jest.fn(),
    find: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findOne: jest.fn(),
    deleteOne: jest.fn()
}));
jest.mock("../src/models/Assignment", () => ({
    countDocuments: jest.fn()
}));

const Course = require("../src/models/Course");
const Assignment = require("../src/models/Assignment");
const { createCourse, deleteCourse } = require("../src/controllers/courseController");

const makeResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe("courseController", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // TC-05: empty course name is a negative test.
    test("TC-05 rejects an empty course name", async () => {
        const req = { body: { name: "   " }, userId: "student-123" };
        const res = makeResponse();

        await createCourse(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Course name cannot be empty."
        });
        expect(Course.create).not.toHaveBeenCalled();
    });

    // TC-06: one character is the minimum valid course name.
    test("TC-06 accepts a one-character course name", async () => {
        const savedCourse = { _id: "course-123", name: "A", user: "student-123" };
        Course.create.mockResolvedValue(savedCourse);

        const req = { body: { name: "A" }, userId: "student-123" };
        const res = makeResponse();

        await createCourse(req, res);

        expect(Course.create).toHaveBeenCalledWith({
            name: "A",
            user: "student-123"
        });
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({
            message: "Course created successfully.",
            course: savedCourse
        });
    });

    // Table-driven boundary test for the controller's 1–100 character rule.
    test.each([
        [1, 201],
        [100, 201],
        [101, 400]
    ])(
        "course name boundary: %i characters returns HTTP %i",
        async (length, expectedStatus) => {
            Course.create.mockResolvedValue({
                _id: "course-boundary",
                name: "A".repeat(length),
                user: "student-123"
            });

            const req = {
                body: { name: "A".repeat(length) },
                userId: "student-123"
            };
            const res = makeResponse();

            await createCourse(req, res);

            expect(res.status).toHaveBeenCalledWith(expectedStatus);
            if (length > 100) {
                expect(Course.create).not.toHaveBeenCalled();
            } else {
                expect(Course.create).toHaveBeenCalled();
            }
        }
    );

    test("prevents deleting a course that still has assignments", async () => {
        Course.findOne.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
        Assignment.countDocuments.mockResolvedValue(2);
        const req = { params: { id: "507f1f77bcf86cd799439011" }, userId: "student-123" };
        const res = makeResponse();

        await deleteCourse(req, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(Course.deleteOne).not.toHaveBeenCalled();
    });

    test("deletes an empty course owned by the signed-in user", async () => {
        Course.findOne.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
        Assignment.countDocuments.mockResolvedValue(0);
        Course.deleteOne.mockResolvedValue({ deletedCount: 1 });
        const req = { params: { id: "507f1f77bcf86cd799439011" }, userId: "student-123" };
        const res = makeResponse();

        await deleteCourse(req, res);

        expect(Assignment.countDocuments).toHaveBeenCalledWith({
            course: "507f1f77bcf86cd799439011",
            user: "student-123"
        });
        expect(Course.deleteOne).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

});
