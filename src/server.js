require("dotenv").config();

const express = require("express");
const path = require("path");
const connectDB = require("./config/database");
const authRoutes = require("./routes/authRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(express.static(path.join(__dirname, "../public")));

app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "StudySync API is running" });
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

async function startServer() {
    if (process.env.MONGODB_URI) {
        await connectDB();
    } else {
        console.warn("MONGODB_URI is not set. Starting frontend without database connection.");
    }

    app.listen(PORT, () => {
        console.log(`StudySync running at http://localhost:${PORT}`);
    });
}

startServer();

module.exports = app;
