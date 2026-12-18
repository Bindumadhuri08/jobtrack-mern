# Code0 Development Log

> The assessment asks for 3 to 5 **real** activities where you used the Code0 VS Code extension.
> Fill this in **from your own sessions**. Reviewers can tell when entries are made up, and you'll be asked about them.
> After that, copy a short version into the README section "AI development experience: Code0".

## How to set up Code0

1. In VS Code: Extensions → search for **Code0** (publisher **frigga**) → Install. Link: https://marketplace.visualstudio.com/items?itemName=frigga.code0
2. Open the `jobtrack-mern` folder in VS Code. (`.vscode/extensions.json` already recommends the extension.)
3. Take a screenshot of each useful Code0 interaction and save it in `docs/screenshots/code0-*.png`. Screenshots are strong evidence.

## Suggested activities (pick 3 to 5 and actually do them)

Each one maps to an area the assessment names.

| # | Area | What to ask Code0 | What you verify yourself |
|---|---|---|---|
| 1 | Application understanding | "Explain the request flow for PATCH /api/applications/:id in this project, from route to database." | Compare its answer with section 2 of `IMPLEMENTATION_GUIDE.md` and the code. Note anything it got wrong. |
| 2 | Component / API development | "Add an optional `salary` field end to end: Mongoose model, zod schema, form field and table column." | Read each change. Run `npm test`. Add a salary in the UI and confirm it saves and shows. |
| 3 | Testing | "Write a Supertest test proving that user B cannot delete user A's application." (Or tests for your new salary field.) | Run the test. Break the code on purpose (remove `user: req.user.id` in `findOwned`) and confirm the test fails, then restore the code. |
| 4 | Debugging | Introduce a bug yourself (for example, move `router.get('/stats')` below `router.get('/:id')`), then ask Code0 why `/api/applications/stats` returns 400. | Confirm its diagnosis is right and the fix makes the tests pass. |
| 5 | Refactoring / review | "Review `applicationController.js` for security issues or code smells." | Decide which suggestions are valid. Accept some, reject others, and write down why. |

## Entry template (one per activity)

### Activity N: <short title>

- **Goal:** what you were trying to do.
- **Prompt to Code0:** the exact question or request (paste it).
- **What Code0 produced:** a summary of its answer or code (a screenshot is better).
- **What I verified independently:** for example "ran `npm test`, 32/32 pass", "tested in the browser", "read the Mongoose docs to confirm X", "its first version forgot to update the zod schema, so I added it".
- **Outcome:** what changed in the code (file names), or what you learned. Note anything you rejected and why.
