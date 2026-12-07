const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Course name is required."],
            trim: true,
            maxlength: [100, "Course name cannot exceed 100 characters."]
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        }
    },
    { timestamps: true }
);

// A student cannot create two courses with the same name (case-insensitive).
courseSchema.index(
    { user: 1, name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
);

module.exports = mongoose.model("Course", courseSchema);
