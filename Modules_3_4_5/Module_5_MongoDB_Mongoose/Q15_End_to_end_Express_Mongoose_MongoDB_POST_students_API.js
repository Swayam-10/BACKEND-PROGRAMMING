import express from "express";
import mongoose from "mongoose";

const app = express();

app.use(express.json());

const studentSchema = new mongoose.Schema({
    studentId: {
        type: String,
        required: true,
        unique: true
    },

    name: {
        type: String,
        required: true
    },

    course: String,
    year: Number,

    marks: {
        type: Number,
        min: 0,
        max: 100
    },

    email: String
});

const Student = mongoose.model("Student", studentSchema);

await mongoose.connect(
    "mongodb://127.0.0.1:27017/collegeDB"
);

app.post("/students", async (req, res) => {
    try {
        const student = await Student.create(req.body);
        res.status(201).json(student);

    } catch (error) {
        res.status(400).json({
            message: "Invalid student data",
            error: error.message
        });
    }
});

app.listen(3000, () => {
    console.log("API running on port 3000");
});
