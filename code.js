/* =========================================
   STUDENT CRUD - SQLITE DATABASE
========================================= */

const studentsTable =
    document.getElementById("studentsTable");


/* =========================================
   CREATE STUDENT
========================================= */

const studentForm =
    document.getElementById("studentForm");

if (studentForm) {

    studentForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const student = {

            studentId:
                document.getElementById("studentId").value.trim(),

            fullName:
                document.getElementById("fullName").value.trim(),

            gender:
                document.getElementById("gender").value,

            dob:
                document.getElementById("dob").value,

            studentClass:
                document.getElementById("studentClass").value,

            stream:
                document.getElementById("stream").value.trim(),

            parentName:
                document.getElementById("parentName").value.trim(),

            phone:
                document.getElementById("phone").value.trim(),

            address:
                document.getElementById("address").value.trim()

        };


        try {

            const response = await fetch("/api/students", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(student)

            });


            const data = await response.json();


            if (!response.ok) {

                alert(
                    data.error ||
                    "Failed to register student."
                );

                return;

            }


            alert(
                "Student registered successfully!"
            );


            studentForm.reset();


            window.location.href =
                "students.html";


        } catch (error) {

            console.error(error);

            alert(
                "Cannot connect to the server."
            );

        }

    });

}


/* =========================================
   READ STUDENTS FROM SQLITE
========================================= */

async function displayStudents() {

    if (!studentsTable) {
        return;
    }


    try {

        const response =
            await fetch("/api/students");


        const students =
            await response.json();


        studentsTable.innerHTML = "";


        if (students.length === 0) {

            studentsTable.innerHTML = `

                <tr>

                    <td colspan="7">
                        No students registered yet.
                    </td>

                </tr>

            `;

            return;

        }


        students.forEach(function (student) {

            const row =
                document.createElement("tr");


            row.innerHTML = `

                <td>
                    ${student.studentId || ""}
                </td>

                <td>
                    ${student.fullName || ""}
                </td>

                <td>
                    ${student.gender || ""}
                </td>

                <td>
                    ${student.studentClass || ""}
                </td>

                <td>
                    ${student.stream || ""}
                </td>

                <td>
                    ${student.phone || ""}
                </td>

                <td>

                    <button
                        onclick="deleteStudent(${student.id})">
                        Delete
                    </button>

                </td>

            `;


            studentsTable.appendChild(row);

        });


    } catch (error) {

        console.error(error);

        studentsTable.innerHTML = `

            <tr>

                <td colspan="7">

                    Failed to load students.

                </td>

            </tr>

        `;

    }

}


/* =========================================
   DELETE STUDENT
========================================= */

async function deleteStudent(id) {

    const confirmDelete =
        confirm(
            "Are you sure you want to delete this student?"
        );


    if (!confirmDelete) {
        return;
    }


    try {

        const response =
            await fetch(
                `/api/students/${id}`,
                {
                    method: "DELETE"
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            alert(
                data.error ||
                "Failed to delete student."
            );

            return;

        }


        alert(
            "Student deleted successfully!"
        );


        displayStudents();


    } catch (error) {

        console.error(error);

        alert(
            "Cannot connect to the server."
        );

    }

}


/* =========================================
   LOAD STUDENTS
========================================= */

displayStudents();