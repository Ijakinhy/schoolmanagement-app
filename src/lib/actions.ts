"use server"
import { clerkClient } from "@clerk/nextjs/server"
import { AnnouncementSchema, AssignmentSchema, AttendanceSchema, ClassSchema, EventSchema, ExamSchema, LessonSchema, ParentSchema, ResultSchema, StudentSchema, SubjectSchema, TeacherSchema } from "./datasource"
import { prisma } from "./prisma"
import { Prisma } from "@/generated/prisma"

// Type for action state with optional error message
export type ActionState = {
    success: boolean;
    error: boolean;
    message?: string;
};

// Helper to extract user-friendly messages from Prisma errors
function getPrismaErrorMessage(error: unknown): string {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
            // Unique constraint violation
            // Target can be array of fields or constraint name string
            const target = error.meta?.target;
            let fieldName = "";

            if (Array.isArray(target) && target.length > 0) {
                // Format: ["email"] or ["username"]
                fieldName = target[0];
            } else if (typeof target === "string") {
                // Format: "Student_email_key" or "Teacher_username_key"
                // Extract field name from constraint name
                const match = target.match(/_([a-z]+)_key$/i);
                if (match) {
                    fieldName = match[1];
                }
            }

            if (fieldName) {
                const fieldMap: Record<string, string> = {
                    username: "Username",
                    email: "Email",
                    phone: "Phone number",
                };
                const displayName = fieldMap[fieldName.toLowerCase()] || fieldName;
                return `${displayName} is already in use. Please choose a different one.`;
            }
            return "A record with this information already exists.";
        }
        if (error.code === "P2003") {
            return "Referenced record not found. Please check your selections.";
        }
        if (error.code === "P2025") {
            return "Record not found. It may have been deleted.";
        }
    }
    // Handle Clerk errors
    if (error && typeof error === "object" && "errors" in error) {
        const clerkError = error as { errors?: Array<{ message?: string }> };
        if (clerkError.errors?.[0]?.message) {
            return clerkError.errors[0].message;
        }
    }
    return "An unexpected error occurred. Please try again.";
}

export const createSubject = async (currentState: { success: boolean, error: boolean }, data: SubjectSchema) => {
    try {
        if (data.id) {
            await prisma.subject.update({
                where: {
                    id: data.id
                },
                data: {
                    name: data.name,
                    teachers: {
                        set: data.teachers.map(teacherId => ({ id: teacherId }))
                    }
                }
            })
            return {
                success: true,
                error: false
            }
        } else {

            await prisma.subject.create({
                data: {
                    name: data.name,
                    teachers: {
                        connect: data.teachers.map(teacherId => ({ id: teacherId }))
                    }
                },
            })
            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteSubject = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.subject.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

//  class  
export const createUpdateClass = async (currentState: { success: boolean, error: boolean }, data: ClassSchema) => {
    try {
        if (data.id) {
            await prisma.class.update({
                where: {
                    id: data.id
                },
                data
            })
            return {
                success: true,
                error: false
            }
        } else {

            await prisma.class.create({
                data
            })
            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteClass = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.class.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

// teacher

export const createUpdateTeacher = async (currentState: ActionState, data: TeacherSchema): Promise<ActionState> => {
    try {
        if (data.id) {
            // UPDATE existing teacher
            const clerk = await clerkClient();
            const user = await clerk.users.updateUser(data.id, {
                username: data.username,
                firstName: data.name,
                lastName: data.surname,
            });

            await prisma.teacher.update({
                where: {
                    id: data.id
                },
                data: {
                    id: user.id,
                    username: data.username,
                    name: data.name,
                    surname: data.surname,
                    address: data.address,
                    email: data.email,
                    phone: data.phone,
                    image: data.image,
                    sex: data.sex,
                    birthday: data.birthday,
                    subjects: {
                        set: data.subjects?.map((subjectId) => ({ id: subjectId }))
                    },
                    classes: {
                        set: data.classes?.map((classId) => ({ id: classId }))
                    }
                }
            })
            return {
                success: true,
                error: false
            }

        } else {
            // CREATE new teacher with cleanup on failure
            const clerk = await clerkClient();
            let createdUserId: string | null = null;

            try {
                const user = await clerk.users.createUser({
                    username: data.username,
                    firstName: data.name,
                    lastName: data.surname,
                    password: data.password,
                    publicMetadata: {
                        role: "teacher",
                    },
                    skipLegalChecks: true,
                    skipPasswordChecks: true,
                    skipPasswordRequirement: true
                });
                createdUserId = user.id;

                await prisma.teacher.create({
                    data: {
                        id: user.id,
                        username: data.username,
                        name: data.name,
                        surname: data.surname,
                        address: data.address,
                        email: data.email,
                        phone: data.phone,
                        image: data.image,
                        sex: data.sex,
                        birthday: data.birthday,
                        subjects: {
                            connect: data.subjects?.map((subjectId) => ({ id: subjectId }))
                        },
                        classes: {
                            connect: data.classes?.map((classId) => ({ id: classId }))
                        }
                    }
                })
                return {
                    success: true,
                    error: false
                }
            } catch (prismaError) {
                // Cleanup: Delete the Clerk user if Prisma creation failed
                if (createdUserId) {
                    try {
                        await clerk.users.deleteUser(createdUserId);
                        console.log(`Cleaned up orphaned Clerk user: ${createdUserId}`);
                    } catch (cleanupError) {
                        console.error("Failed to cleanup Clerk user:", cleanupError);
                    }
                }
                throw prismaError;
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}

export const deleteTeacher = async (currentState: ActionState, data: FormData): Promise<ActionState> => {
    const id = data.get("id") as string
    try {
        (await clerkClient()).users.deleteUser(id)
        await prisma.teacher.delete({
            where: {
                id: id
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}

// student

export const createUpdateStudent = async (currentState: ActionState, data: StudentSchema): Promise<ActionState> => {
    try {
        if (data.id) {
            // UPDATE existing student
            const clerk = await clerkClient();
            const user = await clerk.users.updateUser(data.id, {
                username: data.username,
                firstName: data.name,
                lastName: data.surname,
            });

            await prisma.student.update({
                where: {
                    id: data.id
                },
                data: {
                    id: user.id,
                    username: data.username,
                    name: data.name,
                    surname: data.surname,
                    address: data.address,
                    email: data.email,
                    phone: data.phone,
                    image: data.image,
                    sex: data.sex,
                    birthday: data.birthday,
                    classId: data.classId,
                    gradeId: data.gradeId,
                    parentId: data.parentId,
                }
            })
            return {
                success: true,
                error: false
            }

        } else {
            // CREATE new student with cleanup on failure
            const clerk = await clerkClient();
            let createdUserId: string | null = null;

            try {
                const user = await clerk.users.createUser({
                    username: data.username,
                    firstName: data.name,
                    lastName: data.surname,
                    password: data.password,
                    publicMetadata: {
                        role: "student",
                    },
                    skipLegalChecks: true,
                    skipPasswordChecks: true,
                    skipPasswordRequirement: true
                });
                createdUserId = user.id;

                await prisma.student.create({
                    data: {
                        id: user.id,
                        username: data.username,
                        name: data.name,
                        surname: data.surname,
                        address: data.address,
                        email: data.email,
                        phone: data.phone,
                        image: data.image,
                        sex: data.sex,
                        birthday: data.birthday,
                        classId: data.classId,
                        gradeId: data.gradeId,
                        parentId: data.parentId
                    }
                })
                return {
                    success: true,
                    error: false
                }
            } catch (prismaError) {
                // Cleanup: Delete the Clerk user if Prisma creation failed
                if (createdUserId) {
                    try {
                        await clerk.users.deleteUser(createdUserId);
                        console.log(`Cleaned up orphaned Clerk user: ${createdUserId}`);
                    } catch (cleanupError) {
                        console.error("Failed to cleanup Clerk user:", cleanupError);
                    }
                }
                throw prismaError;
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}

export const deleteStudent = async (currentState: ActionState, data: FormData): Promise<ActionState> => {
    const id = data.get("id") as string
    try {
        (await clerkClient()).users.deleteUser(id)
        await prisma.student.delete({
            where: {
                id: id
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}

// Parent

export const createUpdateParent = async (currentState: ActionState, data: ParentSchema): Promise<ActionState> => {
    try {
        if (data.id) {
            // UPDATE existing parent
            const clerk = await clerkClient();
            const user = await clerk.users.updateUser(data.id, {
                username: data.username,
                firstName: data.name,
                lastName: data.surname,
            });

            await prisma.parent.update({
                where: {
                    id: data.id
                },
                data: {
                    id: user.id,
                    username: data.username,
                    name: data.name,
                    surname: data.surname,
                    address: data.address,
                    email: data.email,
                    phone: data.phone,
                    students: {
                        set: data.students?.map((studentId) => ({ id: studentId }))
                    }
                }
            })
            return {
                success: true,
                error: false
            }

        } else {
            // CREATE new parent with cleanup on failure
            const clerk = await clerkClient();
            let createdUserId: string | null = null;

            try {
                const user = await clerk.users.createUser({
                    username: data.username,
                    firstName: data.name,
                    lastName: data.surname,
                    password: data.password,
                    publicMetadata: {
                        role: "parent",
                    },
                    skipLegalChecks: true,
                    skipPasswordChecks: true,
                    skipPasswordRequirement: true
                });
                createdUserId = user.id;

                await prisma.parent.create({
                    data: {
                        id: user.id,
                        username: data.username,
                        name: data.name,
                        surname: data.surname,
                        address: data.address,
                        email: data.email,
                        phone: data.phone,
                        students: {
                            connect: data.students?.map((studentId) => ({ id: studentId }))
                        }
                    }
                })
                return {
                    success: true,
                    error: false
                }
            } catch (prismaError) {
                // Cleanup: Delete the Clerk user if Prisma creation failed
                if (createdUserId) {
                    try {
                        await clerk.users.deleteUser(createdUserId);
                        console.log(`Cleaned up orphaned Clerk user: ${createdUserId}`);
                    } catch (cleanupError) {
                        console.error("Failed to cleanup Clerk user:", cleanupError);
                    }
                }
                throw prismaError;
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}

export const deleteParent = async (currentState: ActionState, data: FormData): Promise<ActionState> => {
    const id = data.get("id") as string
    try {
        (await clerkClient()).users.deleteUser(id)
        await prisma.parent.delete({
            where: {
                id: id
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true,
            message: getPrismaErrorMessage(error)
        }
    }
}


// Lesson 

export const createUpdateLesson = async (currentState: { success: boolean, error: boolean }, data: LessonSchema) => {
    try {
        if (data.id) {
            await prisma.lesson.update({
                where: {
                    id: data.id
                },
                data: {
                    day: data.day,
                    start: data.start,
                    end: data.end,
                    classId: data.classId,
                    teacherId: data.teacherId,
                    name: data.name,
                    subjectId: data.subjectId
                }
            })
            return {
                success: true,
                error: false
            }

        } else {


            await prisma.lesson.create({
                data: {
                    day: data.day,
                    start: data.start,
                    end: data.end,
                    classId: data.classId,
                    teacherId: data.teacherId,
                    name: data.name,
                    subjectId: data.subjectId

                }

            })
            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteLesson = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.lesson.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

export const createUpdateExam = async (currentState: { success: boolean, error: boolean }, data: ExamSchema) => {
    try {
        if (data.id) {
            await prisma.exam.update({
                where: {
                    id: data.id
                },
                data: {
                    title: data.title,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    lessonId: data.lessonId,
                    results: {
                        set: data.results?.map((resultId) => ({ id: resultId }))
                    }
                }
            })
            return {
                success: true,
                error: false
            }

        } else {

            await prisma.exam.create({
                data: {
                    title: data.title,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    lessonId: data.lessonId,
                    results: {
                        connect: data.results?.map((resultId) => ({ id: resultId }))
                    }

                }

            })

            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteExam = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.exam.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

// Assignment
export const createUpdateAssignment = async (currentState: { success: boolean, error: boolean }, data: AssignmentSchema) => {
    try {
        if (data.id) {
            await prisma.assignment.update({
                where: {
                    id: data.id
                },
                data: {
                    title: data.title,
                    startDate: data.startDate,
                    dueDate: data.dueDate,
                    lessonId: data.lessonId,
                    results: {
                        set: data.results?.map((resultId) => ({ id: resultId }))
                    }
                }
            })
            return {
                success: true,
                error: false
            }

        } else {

            await prisma.assignment.create({
                data: {
                    title: data.title,
                    startDate: data.startDate,
                    dueDate: data.dueDate,
                    lessonId: data.lessonId,
                    results: {
                        connect: data.results?.map((resultId) => ({ id: resultId }))
                    }

                }

            })

            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteAssignment = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.assignment.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}
// Result
export const createUpdateResult = async (currentState: { success: boolean, error: boolean }, data: ResultSchema) => {
    try {
        if (data.id) {
            await prisma.result.update({
                where: {
                    id: data.id
                },
                data
            })
            return {
                success: true,
                error: false
            }

        } else {
            console.log(data);

            await prisma.result.create({
                data: {
                    studentId: data.studentId,
                    assignmentId: data.assignmentId,
                    score: data.score,
                    examId: data.examId === 0 ? null : data.examId
                }
            })

            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteResult = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.result.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

// Attendance
export const createUpdateAttendance = async (currentState: { success: boolean, error: boolean }, data: AttendanceSchema) => {
    try {
        if (data.id) {
            await prisma.attendance.update({
                where: {
                    id: data.id
                },
                data
            })
            return {
                success: true,
                error: false
            }

        } else {
            console.log(data);

            await prisma.attendance.create({
                data: {
                    studentId: data.studentId,
                    lessonId: data.lessonId,
                    present: data.present,
                    date: data.date
                }
            })

            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteAttendance = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.attendance.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

// Event
export const createUpdateEvent = async (currentState: { success: boolean, error: boolean }, data: EventSchema) => {
    try {
        if (data.id) {
            await prisma.event.update({
                where: {
                    id: data.id
                },
                data
            })
            return {
                success: true,
                error: false
            }

        } else {

            const res = await prisma.event.create({
                data: {
                    title: data.title,
                    description: data.description,
                    startTime: data.startTime,
                    endTime: data.endTime,
                    classId: data.classId
                }
            })
            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteEvent = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.event.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}

// Announcement
export const createUpdateAnnouncement = async (currentState: { success: boolean, error: boolean }, data: AnnouncementSchema) => {
    try {
        if (data.id) {
            await prisma.announcement.update({
                where: {
                    id: data.id
                },
                data
            })
            return {
                success: true,
                error: false
            }

        } else {

            const res = await prisma.announcement.create({
                data: {
                    title: data.title,
                    description: data.description,
                    date: data.date,
                    classId: data.classId
                }
            })
            return {
                success: true,
                error: false
            }
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }

    }

}

export const deleteAnnouncement = async (currentState: { success: boolean, error: boolean }, data: FormData) => {
    const id = data.get("id") as string
    try {
        await prisma.announcement.delete({
            where: {
                id: parseInt(id)
            }
        })
        return {
            success: true,
            error: false
        }
    } catch (error) {
        console.log(error)
        return {
            success: false,
            error: true
        }
    }
}
