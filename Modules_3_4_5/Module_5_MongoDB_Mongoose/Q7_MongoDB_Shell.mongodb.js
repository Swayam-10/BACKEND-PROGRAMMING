// Run this code in mongosh or MongoDB Compass Playground.
// Verify before deleting
db.students.find({
    studentId: "S103"
});

// Update S101 marks
db.students.updateOne(
    { studentId: "S101" },
    { $set: { marks: 92 } }
);

// Delete S103
db.students.deleteOne({
    studentId: "S103"
});
