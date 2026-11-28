// Run this code in mongosh or MongoDB Compass Playground.
use collegeDB

db.students.insertMany([
    {
        studentId: "S101",
        name: "Anu",
        course: "CSE",
        marks: 88
    },
    {
        studentId: "S102",
        name: "Ravi",
        course: "ISE",
        marks: 76
    },
    {
        studentId: "S103",
        name: "Meera",
        course: "CSE",
        marks: 91
    }
]);

db.students.find();

db.students.find({
    marks: { $gte: 80 }
});
