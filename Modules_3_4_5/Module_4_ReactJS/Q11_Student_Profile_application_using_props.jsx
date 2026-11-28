function StudentProfile({ name, course, year }) {
    return (
        <section>
            <h2>{name}</h2>
            <p>Course: {course}</p>
            <p>Year: {year}</p>
        </section>
    );
}

export default function App() {
    return (
        <>
            <h1>Student Profiles</h1>

            <StudentProfile
                name="Meera"
                course="CSE"
                year={2}
            />

            <StudentProfile
                name="Ravi"
                course="ECE"
                year={3}
            />
        </>
    );
}
