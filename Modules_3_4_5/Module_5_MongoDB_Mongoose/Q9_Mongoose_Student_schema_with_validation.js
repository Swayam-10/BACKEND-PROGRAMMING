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

    marks: {
        type: Number,
        min: 0,
        max: 100
    }
});
