const express = require("express");
const protect = require("../middleware/authMiddleware");
const {
    listCourses,
    createCourse,
    updateCourse,
    deleteCourse
} = require("../controllers/courseController");

const router = express.Router();

router.use(protect);
router.route("/")
    .get(listCourses)
    .post(createCourse);

router.route("/:id")
    .put(updateCourse)
    .delete(deleteCourse);

module.exports = router;
