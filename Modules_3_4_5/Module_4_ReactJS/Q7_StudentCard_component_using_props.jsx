function StudentCard({ name, course }) {
    return (
        <div>
            <h2>{name}</h2>
            <p>Course: {course}</p>
        </div>
    );
}

export default function App() {
    return (
        <div>
            <StudentCard name="Anu" course="CSE" />
        </div>
    );
}
