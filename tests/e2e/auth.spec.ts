import type { Page } from "@playwright/test";
import { TEST_PERSONAS, type TestPersona } from "../fixtures/testPersonas";
import { expect, test } from "./fixtures/auth.fixture";

async function expectLoggedInAs(page: Page, persona: TestPersona) {
  const response = await page.request.get("/api/auth/userdata");

  expect(await response.json()).toMatchObject({ istid: persona.istid, roles: [persona.role] });
}

test("adminPage is logged in as the admin", async ({ adminPage }) => {
  await expectLoggedInAs(adminPage, TEST_PERSONAS.admin);
});

test("coordinatorPage is logged in as the coordinator", async ({ coordinatorPage }) => {
  await expectLoggedInAs(coordinatorPage, TEST_PERSONAS.coordinator);
});

test("collaboratorPage is logged in as the collaborator", async ({ collaboratorPage }) => {
  await expectLoggedInAs(collaboratorPage, TEST_PERSONAS.collaborator);
});

test("studentPage is logged in as the student", async ({ studentPage }) => {
  await expectLoggedInAs(studentPage, TEST_PERSONAS.student);
});

test("the home page loads its own scripts and styles", async ({ studentPage }) => {
  const failedAssets: string[] = [];
  studentPage.on("requestfailed", (request) => {
    const isAsset = ["script", "stylesheet"].includes(request.resourceType());
    if (isAsset && new URL(request.url()).hostname === "localhost")
      failedAssets.push(request.url());
  });

  const response = await studentPage.goto("/pt");

  expect(response?.ok()).toBe(true);
  expect(failedAssets).toEqual([]);
});
