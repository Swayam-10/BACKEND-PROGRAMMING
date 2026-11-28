// Query string: /students?course=CSE
app.get('/students', (req, res) => {
    const course = req.query.course;
    res.send('Course: ' + course);
});

// Route parameter: /students/101
app.get('/students/:id', (req, res) => {
    const id = req.params.id;
    res.send('Student ID: ' + id);
});
