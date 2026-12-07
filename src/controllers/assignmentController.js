const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Course = require("../models/Course");

const validPriorities = ["Low", "Medium", "High"];
const validStatuses = ["Pending", "In Progress", "Completed"];

const normalizeAssignmentInput = (body = {}) => {
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const courseId = typeof body.courseId === "string" ? body.courseId : "";
    const dueDate = body.dueDate || null;
    const priority = body.priority || "Medium";
    const status = body.status || "Pending";

    if (!title) {
        return { error: "Assignment title is required." };
    }
    if (title.length > 150) {
        return { error: "Assignment title cannot exceed 150 characters." };
    }
    if (description.length > 2000) {
        return { error: "Description cannot exceed 2000 characters." };
    }
    if (!mongoose.isValidObjectId(courseId)) {
        return { error: "Please select a valid course." };
    }
    if (!validPriorities.includes(priority)) {
        return { error: "Please select a valid priority." };
    }
    if (!validStatuses.includes(status)) {
        return { error: "Please select a valid status." };
    }

    let parsedDueDate = null;
    if (dueDate) {
        // Accept YYYY-MM-DD from the date input and store a stable UTC date.
        if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
            return { error: "Please provide a valid due date." };
        }
        parsedDueDate = new Date(`${dueDate}T00:00:00.000Z`);
        if (Number.isNaN(parsedDueDate.getTime()) ||
            parsedDueDate.toISOString().slice(0, 10) !== dueDate) {
            return { error: "Please provide a valid due date." };
        }
    }

    return {
        value: {
            title,
            description,
            course: courseId,
            dueDate: parsedDueDate,
            priority,
            status
        }
    };
};

const listAssignments = async (req, res) => {
    try {
        const assignments = await Assignment.find({ user: req.userId })
            .populate("course", "name")
            .sort({ dueDate: 1, createdAt: -1 });
        return res.status(200).json({ assignments });
    } catch (error) {
        console.error("List assignments error:", error);
        return res.status(500).json({ message: "Unable to retrieve assignments." });
    }
};

const createAssignment = async (req, res) => {
    try {
        const normalized = normalizeAssignmentInput(req.body);
        if (normalized.error) {
            return res.status(400).json({ message: normalized.error });
        }

        const course = await Course.findOne({
            _id: normalized.value.course,
            user: req.userId
        });
        if (!course) {
            return res.status(404).json({ message: "Course not found." });
        }

        const assignment = await Assignment.create({
            ...normalized.value,
            user: req.userId
        });
        await assignment.populate("course", "name");

        return res.status(201).json({
            message: "Assignment created successfully.",
            assignment
        });
    } catch (error) {
        console.error("Create assignment error:", error);
        return res.status(500).json({ message: "Unable to create assignment." });
    }
};

const updateAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid assignment ID." });
        }

        const normalized = normalizeAssignmentInput(req.body);
        if (normalized.error) {
            return res.status(400).json({ message: normalized.error });
        }

        const course = await Course.findOne({
            _id: normalized.value.course,
            user: req.userId
        });
        if (!course) {
            return res.status(404).json({ message: "Course not found." });
        }

        const assignment = await Assignment.findOneAndUpdate(
            { _id: req.params.id, user: req.userId },
            { $set: normalized.value },
            { new: true, runValidators: true }
        ).populate("course", "name");

        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found." });
        }

        return res.status(200).json({
            message: "Assignment updated successfully.",
            assignment
        });
    } catch (error) {
        console.error("Update assignment error:", error);
        return res.status(500).json({ message: "Unable to update assignment." });
    }
};

const deleteAssignment = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid assignment ID." });
        }

        const assignment = await Assignment.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        });

        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found." });
        }

        return res.status(200).json({ message: "Assignment deleted successfully." });
    } catch (error) {
        console.error("Delete assignment error:", error);
        return res.status(500).json({ message: "Unable to delete assignment." });
    }
};

module.exports = {
    listAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
};
