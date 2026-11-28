import { useState } from 'react';

const courses = [
    { id: 1, name: 'Web Development' },
    { id: 2, name: 'Database Systems' },
    { id: 3, name: 'Networks' },
    { id: 4, name: 'Artificial Intelligence' }
];

function CourseCard({ course, onRegister }) {
    return (
        <div>
            <h3>{course.name}</h3>

            <button onClick={() => onRegister(course.name)}>
                Register
            </button>
        </div>
    );
}

export default function App() {
    const [selectedCourse, setSelectedCourse] = useState('');

    return (
        <div>
            <h1>Course Registration</h1>

            {courses.map(course => (
                <CourseCard
                    key={course.id}
                    course={course}
                    onRegister={setSelectedCourse}
                />
            ))}

            <h2>
                {selectedCourse
                    ? `Registered: ${selectedCourse}`
                    : 'No course selected'}
            </h2>
        </div>
    );
}
