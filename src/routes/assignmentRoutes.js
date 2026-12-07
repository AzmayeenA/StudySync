const express = require("express");
const protect = require("../middleware/authMiddleware");
const {
    listAssignments,
    createAssignment,
    updateAssignment,
    deleteAssignment
} = require("../controllers/assignmentController");

const router = express.Router();

router.use(protect);

router.route("/")
    .get(listAssignments)
    .post(createAssignment);

router.route("/:id")
    .put(updateAssignment)
    .delete(deleteAssignment);

module.exports = router;
