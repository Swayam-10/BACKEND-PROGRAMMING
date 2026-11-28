const express = require('express');
const app = express();

app.get('/students', (req, res) => {
    res.json([
        { id: 1, name: 'Anu' }
    ]);
});

// Keep the 404 fallback after all valid routes.
app.use((req, res) => {
    res.status(404).json({
        message: 'Route not found'
    });
});

app.listen(3000, () => {
    console.log('Server running');
});
