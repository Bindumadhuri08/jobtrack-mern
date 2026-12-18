# Code0 Development Log

Tool: CodeZero (Code0) VS Code extension, using its Chat, plan-and-approve Tasks and Git branch workflow.

## Activity 1: Understanding the PATCH status-update flow

- **Goal:** Understand how a status change travels from React to MongoDB.
- **Prompt to Code0:** "Explain step by step what happens when the client sends PATCH to update an application's status, from the React component to MongoDB. Name the actual files and functions."
- **What Code0 produced:** Its first plan files named files that do not exist in this project (StatusButton.jsx, statusService.js, statusRoutes.js). It then read the real code and gave a correct flow: ApplicationsPage.jsx (handleStatusChange) -> applicationsApi.js (update) -> http.js (axios interceptor adds the JWT) -> applicationRoutes.js (requireAuth, validate) -> applicationController.js (findOwned, updateApplication) -> Application.js -> MongoDB.
- **What I verified independently:** I opened each file Code0 named and compared the explanation with section 2 of docs/IMPLEMENTATION_GUIDE.md. [Write anything you found that was missing or different.]
- **Outcome:** I used only Code0's final answer, because its early guess about file names was wrong. Screenshot: docs/screenshots/code0-1.png

## Activity 2: Adding an optional salary field end to end

- **Goal:** Add an optional salary number across model, validation, form, list, seed data and README.
- **Prompt to Code0:** "Add an optional salary number field to applications end to end: model, validator, controller if needed, form, list or details display, and README features table. Show me which files you change."
- **What Code0 produced:** It read the code, wrote a plan, and I approved it in the Tasks panel. It then edited the Application model, the zod validator, seedData.js, ApplicationForm.jsx, ApplicationFormPage.jsx, validation.js, ApplicationsPage.jsx and README.md on its own Git branch.
- **What I verified independently:** I reviewed the git diff and found that Code0 had pasted the jobUrl validation block twice in validation.js, so I removed the duplicate. I found that a blank salary could be saved as 0, because z.coerce.number() turns an empty string into 0, so I added a z.preprocess step so a blank becomes null (the same pattern the file already uses for dates). I ran npm test [write the real result, e.g. 31 server and 6 client tests passed] and tested the Salary column in the browser: the seeded values show and a blank salary shows "-".
- **Outcome:** Salary is stored, validated on both client and server, editable in the form and shown in the list. Merged to main. Screenshot: docs/screenshots/code0-2.png

## Limitation I hit

The free OpenRouter model limit (50 requests a day) stopped Code0 after these two activities, so I documented only the work I actually completed.