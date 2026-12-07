const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    getCurrentUser
} = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");

// Return the current user for a saved, valid login session.
router.get("/me", protect, getCurrentUser);

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

module.exports = router;
