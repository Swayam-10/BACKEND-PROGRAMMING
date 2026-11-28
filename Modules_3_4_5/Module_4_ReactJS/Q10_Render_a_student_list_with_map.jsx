const students = [
    { id: 1, name: 'Anu' },
    { id: 2, name: 'Ravi' }
];

function App() {
    return (
        <ul>
            {students.map(student => (
                <li key={student.id}>
                    {student.name}
                </li>
            ))}
        </ul>
    );
}

export default App;
