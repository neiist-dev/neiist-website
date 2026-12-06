export interface TestPersona {
  istid: string;
  name: string;
  email: string;
  courses: string[];
  role: "admin" | "coordinator" | "member" | "guest";
  membership: { department: string; role: string } | null;
}

const COURSES = ["Engenharia Informática e de Computadores - Taguspark"];

export const TEST_PERSONAS = {
  admin: {
    istid: "ist100001",
    name: "Test Admin",
    email: "ist100001@test.neiist.local",
    courses: COURSES,
    role: "admin",
    membership: { department: "Dev-Team", role: "Coordenador" },
  },
  coordinator: {
    istid: "ist100002",
    name: "Test Coordinator",
    email: "ist100002@test.neiist.local",
    courses: COURSES,
    role: "coordinator",
    membership: { department: "Contacto", role: "Coordenador" },
  },
  collaborator: {
    istid: "ist100003",
    name: "Test Collaborator",
    email: "ist100003@test.neiist.local",
    courses: COURSES,
    role: "member",
    membership: { department: "Contacto", role: "Membro" },
  },
  student: {
    istid: "ist100004",
    name: "Test Student",
    email: "ist100004@test.neiist.local",
    courses: COURSES,
    role: "guest",
    membership: null,
  },
} as const satisfies Record<string, TestPersona>;

export type TestPersonaName = keyof typeof TEST_PERSONAS;
