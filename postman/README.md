# ShuttleCoach API Postman collection

This collection targets the checked-in Spring MVC controllers and DTOs. All endpoints require a Supabase access token except the two deliberate authentication-failure requests, which verify the security boundary.

## Files

- `ShuttleCoach-API.postman_collection.json` — requests and Postman assertions.
- `ShuttleCoach-Local.postman_environment.json` — local URLs, token slot, session IDs, and catalog selection variables.

Import both files into Postman, select the **ShuttleCoach Local** environment, and set `accessToken` to a valid Supabase access token before using authenticated requests. The environment starts with an empty token and contains no real credentials.

## Prerequisites and catalog IDs

1. Start the backend at `http://localhost:8080` with its required database and Supabase JWT configuration.
2. Confirm the local database has active shot types and at least one position/shot rule that references an active shot type.
3. Run **C. Practice configuration** in order: court positions, shot types, then position-shot rules. The last request selects the first rule whose shot type is active and fills `playerPositionId`, `opponentPositionId`, and `shotTypeId` in the environment.
4. If no matching rule is found, select IDs manually from the returned catalogs/rules and set those three environment values. Session creation validates the selected combination server-side; the collection does not invent catalog IDs.

## Recommended request order

1. **A. Authentication checks** — no-token and deliberately invalid-token requests should each return `401` with `code: "UNAUTHORIZED"`. The valid-token request should return `200`.
2. **B. Profile** — confirms the valid token resolves to a profile.
3. **C. Practice configuration** — loads actual IDs and selects a compatible set when available.
4. **D. Practice session lifecycle** — first sends a validation-only invalid body (expected 400, no persistence), then creates one repetition, stores `sessionId` from the actual `PracticeSessionCreatedResponse.id`, and exercises history, detail, progress, start, pause/resume, preparation, MOVE, SHOT, return-centre, and recovery.
5. **E. Early termination** — creates a second session, stores `terminationSessionId`, and terminates it while it is still `CREATED` using a valid reason.

Run lifecycle requests sequentially. The collection uses `preparationTimeSeconds: 0` and `recoveryTimeSeconds: 0` so the server-authoritative timers are immediately eligible for completion. It uses `repetitionDurationSeconds: 1` (positive as required). The actual lifecycle rules remain on the backend.

`confirmReturnCentre` starts the recovery timer itself. The controller also exposes `POST /recovery/start`, but the service rejects that call in the normal flow because the timer has already started. The collection includes it after return-centre with the expected `409 CONFLICT`, then continues to recovery completion.

## Request contract notes

Create body follows `CreatePracticeSessionRequest` exactly:

```json
{
  "playerPositionIds": [1],
  "opponentPositionIds": [2],
  "shotTypeIds": [1],
  "plannedRepetitions": 1,
  "recoveryTimeSeconds": 0,
  "repetitionDurationSeconds": 1,
  "preparationTimeSeconds": 0
}
```

The example above illustrates shape only; the imported collection uses environment variables for the three IDs, filled from the catalogs/rules. Do not rely on the example numeric IDs existing in your database.

Termination body follows `TerminatePracticeSessionRequest`:

```json
{"reason":"Postman API verification"}
```

## Assertions and expected responses

- Create returns `201 Created`, JSON, and a `Location` header; its response ID is saved to `sessionId`.
- Read, config, history, profile, and successful lifecycle operations return `200 OK`.
- Early termination returns `200 OK` with status `ABANDONED` and the submitted reason.
- The added invalid-session-body request submits empty selections and out-of-range values; it expects `400` with `code: "VALIDATION_FAILED"`, `message`, and object-valued `details`. Bean validation rejects it before persistence, so it creates no session.
- Session history must include the session created in this run; detail and progress must return the captured session ID.
- Invalid lifecycle state returns `409` with a generic conflict message; internal exception messages are not returned.
- Missing/invalid bearer tokens return `401` with the API error format: `{ "code": "UNAUTHORIZED", "message": "Authentication is required", "details": {} }`.

## Manual setup and limits

- A valid access token must be obtained from the configured Supabase project and pasted into the local environment by the developer. Do not save or share a populated environment export containing a real token.
- The collection uses only the configured current user. It verifies that the session created by this run appears in that user's history and that detail/progress responses match the captured session ID. Response DTOs do not expose an owner UUID, so direct owner-UUID comparison is not supported by the current API. Cross-user reads return not-found through the owner-scoped service lookup; testing that requires a separate account and a session created specifically for that test, so it is not run automatically. There is no controller operation that accepts a caller-supplied owner ID to exercise a 403 over HTTP.
- JWKS signature validation depends on the live Supabase signing-key configuration. A local Postman run cannot establish that production signing configuration is correct by itself.
- History pagination currently follows Spring Data's returned `Page` JSON representation.
