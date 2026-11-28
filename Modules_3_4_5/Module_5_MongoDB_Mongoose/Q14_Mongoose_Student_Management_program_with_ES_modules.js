import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
    studentId: {
        type: String,
        required: true
    },

    name: {
        type: String,
        required: true
    },

    marks: {
        type: Number,
        min: 0,
        max: 100
    }
});

const Student = mongoose.model("Student", studentSchema);

async function main() {
    try {
        await mongoose.connect(
            "mongodb://127.0.0.1:27017/collegeDB"
        );

        console.log("MongoDB connected");

        await Student.create({
            studentId: "S105",
            name: "Divya",
            marks: 89
        });

        console.log("Student inserted successfully");

        const students = await Student.find({
            marks: { $gte: 80 }
        });

        console.log(students);

    } catch (error) {
        console.log(error);

    } finally {
        await mongoose.disconnect();
        console.log("MongoDB disconnected");
    }
}

main();
