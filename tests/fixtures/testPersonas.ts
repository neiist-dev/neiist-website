export const testPersonas = {
  admin: {
    istid: "ist100001",
    name: "Test Admin",
    email: "ist100001@example.test",
    membership: { department: "Direção", role: "Presidente" },
  },
  coordinator: {
    istid: "ist100002",
    name: "Test Coordinator",
    email: "ist100002@example.test",
    membership: { department: "Contacto", role: "Coordenador" },
  },
  collaborator: {
    istid: "ist100003",
    name: "Test Collaborator",
    email: "ist100003@example.test",
    membership: { department: "Contacto", role: "Membro" },
  },
  student: {
    istid: "ist100004",
    name: "Test Student",
    email: "ist100004@example.test",
    membership: null,
  },
} as const;
