// Run this code in mongosh or MongoDB Compass Playground.
// Students with marks >= 80
db.students.find({
    marks: { $gte: 80 }
});

// Students in CSE or ISE
db.students.find({
    course: { $in: ["CSE", "ISE"] }
});

// Show only name and marks; hide _id
db.students.find(
    {},
    {
        name: 1,
        marks: 1,
        _id: 0
    }
);

// Top three students by marks
db.students.find()
    .sort({ marks: -1 })
    .limit(3);
