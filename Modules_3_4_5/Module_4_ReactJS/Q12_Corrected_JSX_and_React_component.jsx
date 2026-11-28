function Card({ name, course }) {
    return (
        <div className="student">
            <h2>{name}</h2>
            <p>Course: {course}</p>
        </div>
    );
}

export default function App() {
    return (
        <Card
            name="Anu"
            course="CSE"
        />
    );
}
