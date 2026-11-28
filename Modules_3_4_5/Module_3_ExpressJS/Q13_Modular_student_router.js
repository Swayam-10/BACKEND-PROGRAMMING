// routes/students.js
const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    res.json([
        { id: 1, name: 'Anu' }
    ]);
});

module.exports = router;


// app.js
const express = require('express');
const app = express();

const studentsRouter = require('./routes/students');

app.use('/students', studentsRouter);

app.listen(3000, () => {
    console.log('Server running on port 3000');
});
