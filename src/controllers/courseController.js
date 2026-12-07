const mongoose = require("mongoose");
const Course = require("../models/Course");
const Assignment = require("../models/Assignment");

const listCourses = async (req, res) => {
    try {
        const courses = await Course.find({ user: req.userId }).sort({ name: 1 });
        return res.status(200).json({ courses });
    } catch (error) {
        console.error("List courses error:", error);
        return res.status(500).json({ message: "Unable to retrieve courses." });
    }
};

const createCourse = async (req, res) => {
    try {
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";

        if (!name) {
            return res.status(400).json({ message: "Course name cannot be empty." });
        }
        if (name.length > 100) {
            return res.status(400).json({ message: "Course name cannot exceed 100 characters." });
        }

        const course = await Course.create({ name, user: req.userId });
        return res.status(201).json({ message: "Course created successfully.", course });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "You already have a course with this name." });
        }
        console.error("Create course error:", error);
        return res.status(500).json({ message: "Unable to create course." });
    }
};

const updateCourse = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid course ID." });
        }

        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
        if (!name) {
            return res.status(400).json({ message: "Course name cannot be empty." });
        }
        if (name.length > 100) {
            return res.status(400).json({ message: "Course name cannot exceed 100 characters." });
        }

        const course = await Course.findOneAndUpdate(
            { _id: req.params.id, user: req.userId },
            { $set: { name } },
            { new: true, runValidators: true }
        );

        if (!course) {
            return res.status(404).json({ message: "Course not found." });
        }
        return res.status(200).json({ message: "Course updated successfully.", course });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "You already have a course with this name." });
        }
        console.error("Update course error:", error);
        return res.status(500).json({ message: "Unable to update course." });
    }
};

const deleteCourse = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid course ID." });
        }

        const course = await Course.findOne({
            _id: req.params.id,
            user: req.userId
        });

        if (!course) {
            return res.status(404).json({ message: "Course not found." });
        }

        const assignmentCount = await Assignment.countDocuments({
            course: course._id,
            user: req.userId
        });

        if (assignmentCount > 0) {
            return res.status(409).json({
                message: `This course still has ${assignmentCount} assignment${assignmentCount === 1 ? "" : "s"}. Delete or move those assignments before deleting the course.`
            });
        }

        await Course.deleteOne({ _id: course._id, user: req.userId });
        return res.status(200).json({ message: "Course deleted successfully." });
    } catch (error) {
        console.error("Delete course error:", error);
        return res.status(500).json({ message: "Unable to delete course." });
    }
};

module.exports = { listCourses, createCourse, updateCourse, deleteCourse };
