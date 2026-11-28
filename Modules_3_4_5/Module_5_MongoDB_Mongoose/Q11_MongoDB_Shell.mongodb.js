// Run this code in mongosh or MongoDB Compass Playground.
use collegeDB

// CREATE
db.students.insertMany([
    { studentId: "S101", name: "Anu", course: "CSE", marks: 88 },
    { studentId: "S102", name: "Ravi", course: "ISE", marks: 76 },
    { studentId: "S103", name: "Meera", course: "CSE", marks: 91 }
]);

// READ all
db.students.find();

// READ CSE students
db.students.find({ course: "CSE" });

// READ marks >= 80
db.students.find({ marks: { $gte: 80 } });

// UPDATE S101
db.students.updateOne(
    { studentId: "S101" },
    { $set: { marks: 92 } }
);

// DELETE S103
db.students.deleteOne({ studentId: "S103" });
