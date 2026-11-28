// Run this code in mongosh or MongoDB Compass Playground.
// Embedding: address stored inside the student document
{
    studentId: "S101",
    name: "Anu",
    course: "CSE",
    address: {
        city: "Bangalore",
        state: "Karnataka"
    }
}

// Referencing: student document refers to a course document
{
    studentId: "S101",
    name: "Anu",
    courseId: "C101"
}

// Separate course document
{
    courseId: "C101",
    courseName: "Computer Science"
}
