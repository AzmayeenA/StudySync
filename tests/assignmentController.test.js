jest.mock("../src/models/Assignment", () => ({
    find: jest.fn(),
    create: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findOneAndDelete: jest.fn()
}));

jest.mock("../src/models/Course", () => ({
    findOne: jest.fn()
}));

const Assignment = require("../src/models/Assignment");
const Course = require("../src/models/Course");
const {
    createAssignment,
    deleteAssignment
} = require("../src/controllers/assignmentController");

const makeResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};

describe("assignmentController", () => {
    beforeEach(() => jest.clearAllMocks());

    test("rejects an assignment without a title", async () => {
        const req = {
            body: { title: "  ", courseId: "507f1f77bcf86cd799439011" },
            userId: "507f1f77bcf86cd799439022"
        };
        const res = makeResponse();

        await createAssignment(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: "Assignment title is required."
        });
        expect(Assignment.create).not.toHaveBeenCalled();
    });

    test("rejects an assignment when the selected course belongs to another user or does not exist", async () => {
        Course.findOne.mockResolvedValue(null);
        const req = {
            body: {
                title: "Project report",
                courseId: "507f1f77bcf86cd799439011"
            },
            userId: "507f1f77bcf86cd799439022"
        };
        const res = makeResponse();

        await createAssignment(req, res);

        expect(Course.findOne).toHaveBeenCalledWith({
            _id: "507f1f77bcf86cd799439011",
            user: "507f1f77bcf86cd799439022"
        });
        expect(res.status).toHaveBeenCalledWith(404);
        expect(Assignment.create).not.toHaveBeenCalled();
    });

    test("creates an assignment for a course owned by the signed-in user", async () => {
        Course.findOne.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
        const savedAssignment = {
            _id: "507f1f77bcf86cd799439033",
            title: "Project report",
            populate: jest.fn().mockResolvedValue({
                _id: "507f1f77bcf86cd799439033",
                title: "Project report"
            })
        };
        Assignment.create.mockResolvedValue(savedAssignment);

        const req = {
            body: {
                title: "Project report",
                description: "Write the final report",
                courseId: "507f1f77bcf86cd799439011",
                dueDate: "2026-12-10",
                priority: "High"
            },
            userId: "507f1f77bcf86cd799439022"
        };
        const res = makeResponse();

        await createAssignment(req, res);

        expect(Assignment.create).toHaveBeenCalledWith(expect.objectContaining({
            title: "Project report",
            description: "Write the final report",
            course: "507f1f77bcf86cd799439011",
            user: "507f1f77bcf86cd799439022",
            priority: "High",
            status: "Pending"
        }));
        expect(res.status).toHaveBeenCalledWith(201);
    });

    test("does not delete an assignment owned by another user", async () => {
        Assignment.findOneAndDelete.mockResolvedValue(null);
        const req = {
            params: { id: "507f1f77bcf86cd799439033" },
            userId: "507f1f77bcf86cd799439022"
        };
        const res = makeResponse();

        await deleteAssignment(req, res);

        expect(Assignment.findOneAndDelete).toHaveBeenCalledWith({
            _id: "507f1f77bcf86cd799439033",
            user: "507f1f77bcf86cd799439022"
        });
        expect(res.status).toHaveBeenCalledWith(404);
    });
});
