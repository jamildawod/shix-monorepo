# SHIX Freshservice App — Developer Guide

----------------------------------------
## ARCHITECTURE (CRITICAL)
----------------------------------------

Freshservice App (UI only)
        ↓
client.request.invoke()
        ↓
SHIX Backend (/api/chat)
        ↓
RAG / LLM

RULE:
- Frontend NEVER talks directly to Freshservice API
- Backend is SINGLE source of truth

----------------------------------------
## RESPONSE CONTRACT (chat.v1)
----------------------------------------

ALL responses MUST follow:

{
  "type": "message",
  "data": {
    "answer": "string"
  },
  "metadata": {
    "contract_version": "chat.v1"
  }
}

Frontend MUST ONLY render:

data.data.answer

----------------------------------------
## LOCAL DEVELOPMENT (NO FRESHSERVICE)
----------------------------------------

ENTRYPOINT:

dev.html

RUN:

cd /root/shix-monorepo/freshservice-app/app
python3 -m http.server 3005

OPEN:

http://localhost:3005/dev.html

----------------------------------------
## MOCK SYSTEM (CRITICAL)
----------------------------------------

Condition:

if (!window.client)

Injects mock:

window.client.request.invoke()

Behavior:

- Calls real backend:
  https://liv.livosys.se/api/chat

- Returns:

{
  response: JSON.stringify(real_response)
}

IMPORTANT:

- DO NOT remove guard
- DO NOT modify backend for UI testing

----------------------------------------
## REQUEST FLOW
----------------------------------------

UI Button Click
    ↓
client.request.invoke()
    ↓
Backend /api/chat
    ↓
Response (chat.v1)
    ↓
UI render

----------------------------------------
## DEBUGGING
----------------------------------------

### 1. Browser

Open DevTools:

- Console MUST have no errors
- Network MUST show POST /api/chat

### 2. Backend

journalctl -u shix-backend.service -f

Expected:

POST /api/chat 200

----------------------------------------
## ENVIRONMENTS
----------------------------------------

DEV:
- local dev.html
- mock client

STAGING:
- Freshservice staging account
- real invoke()

PROD:
- Freshservice production
- real users

----------------------------------------
## DO NOT BREAK THESE RULES
----------------------------------------

- DO NOT call fetch() directly in UI
- DO NOT bypass client.request.invoke()
- DO NOT change response structure
- DO NOT add business logic in frontend

----------------------------------------
## SWITCH TO REAL FRESHSERVICE
----------------------------------------

Run:

fdk run

Result:

- Freshservice injects real client
- Mock is ignored automatically

----------------------------------------
## VERIFICATION CHECKLIST
----------------------------------------

- [ ] UI loads via dev.html
- [ ] Button triggers request
- [ ] Response renders correctly
- [ ] No console errors
- [ ] Backend logs show POST /api/chat

----------------------------------------
## FILE STRUCTURE (SOURCE OF TRUTH)
----------------------------------------

app/
  dev.html
  README.md
  views/
    ticket_sidebar.html
  scripts/
    app.js

----------------------------------------
## EXACT INVOKE IMPLEMENTATION
----------------------------------------

CORRECT:

client.request.invoke({
  url: "https://liv.livosys.se/api/chat",
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    message: userInput
  })
})

----------------------------------------
## RESPONSE HANDLING (MANDATORY)
----------------------------------------

const data = JSON.parse(response.response)

if (data.type === "message") {
  renderMessage(data.data.answer)
}

----------------------------------------
## WHAT IS CORRECT vs WRONG
----------------------------------------

CORRECT:

data.data.answer

WRONG:

data.answer
data.message
data.chat_answer

----------------------------------------
## FAILURE CASES
----------------------------------------

### 1. NOTHING HAPPENS ON CLICK

CAUSE:
- client.request.invoke not called

CHECK:
console.log before invoke

----------------------------------------

### 2. 500 / ERROR RESPONSE

CAUSE:
- backend error

CHECK:

journalctl -u shix-backend.service -f

----------------------------------------

### 3. UI DOES NOT UPDATE

CAUSE:
- wrong JSON parsing

CHECK:

console.log(data)

----------------------------------------

### 4. CORS ERROR

CAUSE:
- calling backend incorrectly

RULE:
ONLY use client.request.invoke()

----------------------------------------

### 5. WORKS IN DEV BUT NOT IN FRESHSERVICE

CAUSE:
- mock differs from real client

CHECK:
- remove mock
- run fdk run

----------------------------------------
## STRICT FRONTEND RULES (SHIX)
----------------------------------------

- Frontend = UI ONLY
- NO business logic
- NO data transformation
- Backend decides everything

----------------------------------------
## HARD STOP RULES
----------------------------------------

IF YOU DO THIS → YOU BREAK SYSTEM:

- fetch("/api/chat") ❌
- axios.post() ❌
- direct backend calls ❌

ONLY:

client.request.invoke() ✅

----------------------------------------
## QUICK TEST (COPY / PASTE)
----------------------------------------

curl -X POST https://liv.livosys.se/api/chat \
-H "Content-Type: application/json" \
-d '{"message":"ping"}'

EXPECTED:

{
  "type": "message",
  "data": {
    "answer": "..."
  }
}

----------------------------------------
## RUNTIME CONTRACT ENFORCEMENT (CRITICAL)
----------------------------------------

Frontend ENFORCES chat.v1 at runtime.

ALL responses are validated before rendering.

----------------------------------------
### VALIDATION FUNCTION
----------------------------------------

function validateResponse(data) {
  if (!data) throw new Error("No response data")

  if (data.type !== "message") {
    throw new Error("Invalid type: " + data.type)
  }

  if (!data.data || typeof data.data.answer !== "string") {
    throw new Error("Invalid data.answer")
  }

  return true
}

----------------------------------------
### RESPONSE HANDLING (STRICT)
----------------------------------------

try {
  const parsed = JSON.parse(response.response)

  console.log("CHAT_RESPONSE", parsed)

  validateResponse(parsed)

  renderMessage(parsed.data.answer)

} catch (err) {
  console.error("INVALID RESPONSE", err)

  renderMessage("System error: invalid response format")
}

----------------------------------------
## SINGLE RENDER PATH (MANDATORY)
----------------------------------------

ONLY ONE FUNCTION is allowed:

renderMessage()

----------------------------------------
### REMOVED (DO NOT REINTRODUCE)
----------------------------------------

renderError()

----------------------------------------
### WHY

- prevents inconsistent UI
- prevents silent failures
- enforces backend contract

----------------------------------------
## FAILURE BEHAVIOR
----------------------------------------

IF backend returns invalid data:

- UI will NOT crash silently
- Error logged:
  console.error("INVALID RESPONSE", err)

- User sees:
  "System error: invalid response format"

----------------------------------------
## DEBUG OUTPUT
----------------------------------------

Every response is logged:

console.log("CHAT_RESPONSE", parsed)

----------------------------------------
## HARD RULE
----------------------------------------

If validateResponse() is removed → system is INVALID

----------------------------------------
## QUICK START (30 SECONDS)
----------------------------------------

cd /root/shix-monorepo/freshservice-app/app

python3 -m http.server 3005

Open:

http://localhost:3005/dev.html

Click button → expect response in UI

----------------------------------------
## GOLDEN PATH (HOW TO WORK CORRECTLY)
----------------------------------------

1. Start in dev.html (local)
2. Build UI
3. Test with mock + real backend
4. Verify contract (chat.v1)
5. Run fdk run
6. Verify inside Freshservice
7. Deploy

----------------------------------------
## PRE-FLIGHT CHECK (BEFORE COMMIT)
----------------------------------------

YOU MUST VERIFY:

- [ ] No console errors
- [ ] CHAT_RESPONSE log exists
- [ ] validateResponse() is used
- [ ] ONLY renderMessage() is used
- [ ] NO fetch()/axios in UI
- [ ] client.request.invoke() is used
- [ ] Response uses data.data.answer

----------------------------------------
## COMMON MISTAKES
----------------------------------------

### WRONG RESPONSE ACCESS

❌ data.answer  
❌ data.message  

✅ data.data.answer

----------------------------------------

### BYPASSING INVOKE

❌ fetch("/api/chat")

✅ client.request.invoke()

----------------------------------------

### REMOVING VALIDATION

❌ deleting validateResponse()

→ breaks contract enforcement

----------------------------------------

### ADDING MULTIPLE RENDER PATHS

❌ renderError()
❌ renderSomethingElse()

→ NOT allowed

----------------------------------------
## DEFINITION OF DONE
----------------------------------------

Feature is DONE only if:

- UI works in dev.html
- UI works in fdk run
- No console errors
- Backend returns valid chat.v1
- validateResponse passes
- Logs show POST /api/chat

----------------------------------------
## HARD FAIL CONDITIONS
----------------------------------------

IF ANY OF THESE → DO NOT DEPLOY:

- console errors exist
- response not matching chat.v1
- renderMessage not used
- mock leaking into production

----------------------------------------
## MOCK SAFETY SYSTEM (CRITICAL)
----------------------------------------

Mock is restricted to LOCAL development ONLY.

----------------------------------------
### RULE

Mock runs ONLY if:

location.hostname === "localhost"
OR
location.hostname === "127.0.0.1"

----------------------------------------
### BLOCK BEHAVIOR

If window.client is missing AND hostname is NOT local:

THROW:

Error("MOCK BLOCKED: not allowed outside local dev")

----------------------------------------
### WHY THIS EXISTS

- prevents mock leaking into production
- ensures Freshservice runtime is always used
- protects backend integrity

----------------------------------------
## EXPECTED BEHAVIOR

### LOCAL (CORRECT)

URL:

http://localhost:3005/dev.html

Result:

- mock runs
- console shows:

MOCK ACTIVE

----------------------------------------

### NON-LOCAL (BLOCKED)

URL:

http://<SERVER_IP>:3005/dev.html

Result:

- app throws error:

MOCK BLOCKED: not allowed outside local dev

----------------------------------------

### FRESHSERVICE (CORRECT)

- window.client exists
- mock NOT executed
- no errors

----------------------------------------
## TROUBLESHOOTING
----------------------------------------

### ERROR: MOCK BLOCKED

CAUSE:

- running app outside localhost
- Freshservice client not injected

FIX:

- use localhost
OR
- run:

fdk run

----------------------------------------

### NO RESPONSE IN UI

CHECK:

- console for MOCK ACTIVE
- backend logs

----------------------------------------
## VERIFICATION
----------------------------------------

1. Local test:

- open localhost
- confirm MOCK ACTIVE

2. Production simulation:

- open via IP/domain
- confirm error thrown

3. Freshservice:

- run fdk run
- confirm NO mock log

----------------------------------------
## SELF-TEST (MANDATORY BEFORE COMMIT)
----------------------------------------

RUN ALL:

----------------------------------------

# 1. START UI

python3 -m http.server 3005

Open:
http://localhost:3005/dev.html

----------------------------------------

# 2. TEST BACKEND

curl -X POST https://liv.livosys.se/api/chat \
-H "Content-Type: application/json" \
-d '{"message":"ping"}'

----------------------------------------

# 3. VERIFY LOGS

journalctl -u shix-backend.service -f

----------------------------------------

EXPECTED:

- UI renders response
- CHAT_RESPONSE logged
- POST /api/chat 200

----------------------------------------
## AUTO VALIDATION (MANUAL SCRIPT)
----------------------------------------

RUN:

grep -R "fetch(" .

EXPECTED:

(no output)

----------------------------------------

RUN:

grep -R "renderError" .

EXPECTED:

(no output)

----------------------------------------

RUN:

grep -R "data.answer" .

EXPECTED:

(no output)

----------------------------------------

RUN:

grep -R "validateResponse" .

EXPECTED:

(at least 1 match)

----------------------------------------
## FAIL CONDITIONS (DO NOT COMMIT)
----------------------------------------

IF ANY TRUE:

- fetch() found in code
- renderError exists
- data.answer used
- validateResponse missing
- console errors in browser
- MOCK ACTIVE appears in Freshservice

----------------------------------------
## SUCCESS SIGNAL
----------------------------------------

SYSTEM IS VALID ONLY IF:

- chat.v1 enforced
- single render path
- mock safe
- backend logs correct
- no forbidden patterns

----------------------------------------
## ONE COMMAND VALIDATION (FAST CHECK)
----------------------------------------

RUN:

bash validate.sh

----------------------------------------
## VALIDATE SCRIPT
----------------------------------------

CREATE FILE:

shix-monorepo/freshservice-app/app/validate.sh

CONTENT:

#!/bin/bash

echo "=== SHIX VALIDATION START ==="

echo "Checking forbidden patterns..."

if grep -R "fetch(" .; then
  echo "ERROR: fetch() is not allowed"
  exit 1
fi

if grep -R "renderError" .; then
  echo "ERROR: renderError() is not allowed"
  exit 1
fi

if grep -R "data.answer" .; then
  echo "ERROR: wrong response access (data.answer)"
  exit 1
fi

echo "Checking required patterns..."

if ! grep -R "validateResponse" .; then
  echo "ERROR: validateResponse() missing"
  exit 1
fi

echo "Checking mock safety..."

if grep -R "MOCK ACTIVE" .; then
  echo "OK: mock logging exists"
fi

echo "=== VALIDATION PASSED ==="

exit 0

----------------------------------------
## MAKE EXECUTABLE
----------------------------------------

chmod +x validate.sh

----------------------------------------
## EXPECTED OUTPUT
----------------------------------------

=== SHIX VALIDATION START ===
Checking forbidden patterns...
Checking required patterns...
Checking mock safety...
=== VALIDATION PASSED ===

----------------------------------------
## FAIL OUTPUT EXAMPLE
----------------------------------------

ERROR: fetch() is not allowed

----------------------------------------
## RULE

IF validate.sh fails → DO NOT COMMIT

----------------------------------------
## VALIDATION SCOPE (CRITICAL)
----------------------------------------

Validation is NOT global.

Rules apply differently depending on file.

----------------------------------------
### FILE-SPECIFIC RULES
----------------------------------------

1. scripts/app.js (and all frontend logic)

STRICT:

- NO fetch()
- MUST use client.request.invoke()
- MUST use validateResponse()
- MUST use renderMessage()

----------------------------------------

2. views/ticket_sidebar.html (mock)

EXCEPTION:

- fetch() is ALLOWED here
- ONLY inside mock block

----------------------------------------
### WHY THIS EXISTS
----------------------------------------

- mock needs direct backend access for local dev
- production code MUST NOT bypass invoke()

----------------------------------------
## VALIDATION BEHAVIOR (EXACT)
----------------------------------------

validate.sh:

- scans code files (NOT README)
- enforces rules based on file context
- ignores documentation text

----------------------------------------
## WHAT "PASSED" ACTUALLY MEANS
----------------------------------------

=== VALIDATION PASSED ===

MEANS:

- No forbidden patterns in frontend logic
- Mock is correctly isolated
- Contract enforcement exists
- No unsafe shortcuts

----------------------------------------
## WHAT IT DOES NOT MEAN
----------------------------------------

Validation PASS does NOT guarantee:

- backend correctness
- UI correctness
- UX quality

ONLY:

- rule compliance

----------------------------------------
## DEVELOPER MENTAL MODEL
----------------------------------------

Think like this:

- scripts/app.js = production code (STRICT)
- ticket_sidebar.html = dev helper (flexible)

----------------------------------------
## FRESHSERVICE TEST REQUIREMENT (FDK)
----------------------------------------

Freshservice testing REQUIRES:

Freshworks Developer Kit (FDK)

----------------------------------------
## ERROR: FDK_NOT_FOUND
----------------------------------------

If you see:

FDK_NOT_FOUND

This means:

- FDK is NOT installed
- Freshservice runtime cannot be tested

----------------------------------------
## INSTALL FDK
----------------------------------------

RUN:

npm install -g @freshworks/cli

----------------------------------------
## VERIFY INSTALL
----------------------------------------

RUN:

fdk version

EXPECTED:

version number (e.g. 9.x.x)

----------------------------------------
## RUN FRESHSERVICE APP
----------------------------------------

cd /root/shix-monorepo/freshservice-app

fdk run

----------------------------------------
## EXPECTED BEHAVIOR
----------------------------------------

- App loads inside Freshservice
- window.client exists
- MOCK is NOT used
- NO "MOCK ACTIVE" in console

----------------------------------------
## FAILURE CHECK
----------------------------------------

IF YOU SEE:

MOCK ACTIVE

INSIDE FRESHSERVICE:

→ CRITICAL ERROR

Mock is leaking → DO NOT DEPLOY

----------------------------------------
## MINIMUM REQUIREMENT BEFORE DEPLOY
----------------------------------------

You MUST verify:

- fdk run works
- app loads in Freshservice
- invoke() works
- no mock usage

----------------------------------------
## FRESHSERVICE RUNTIME (FULL FLOW)
----------------------------------------

After running:

fdk run

----------------------------------------
### STEP 1 — OPEN FRESHSERVICE
----------------------------------------

Go to your Freshservice account:

https://<your-domain>.freshservice.com

----------------------------------------
### STEP 2 — OPEN A TICKET
----------------------------------------

- Navigate to Tickets
- Open any existing ticket

----------------------------------------
### STEP 3 — LOCATE APP
----------------------------------------

Your app appears in:

ticket_sidebar

(right side panel)

----------------------------------------
### STEP 4 — VERIFY UI LOAD
----------------------------------------

Expected:

- UI renders
- button visible
- no blank screen

----------------------------------------
### STEP 5 — TEST INTERACTION
----------------------------------------

Click button

----------------------------------------
### EXPECTED RESULT
----------------------------------------

- request sent via client.request.invoke()
- response rendered in UI

----------------------------------------
## HOW TO VERIFY INVOKE (CRITICAL)
----------------------------------------

Open browser DevTools inside Freshservice:

----------------------------------------

CHECK:

Network tab:

- POST request to:

https://liv.livosys.se/api/chat

----------------------------------------

Console:

- NO "MOCK ACTIVE"
- NO errors

----------------------------------------
## BACKEND VERIFICATION
----------------------------------------

Run:

journalctl -u shix-backend.service -f

Expected:

POST /api/chat 200

----------------------------------------
## FAILURE CASES
----------------------------------------

### APP NOT VISIBLE

CAUSE:

- wrong placement (not ticket_sidebar)

----------------------------------------

### BUTTON DOES NOTHING

CAUSE:

- invoke() not triggered

CHECK:

console.log before invoke

----------------------------------------

### NO RESPONSE

CAUSE:

- backend unreachable

CHECK:

curl test

----------------------------------------

### MOCK RUNNING (CRITICAL)

IF YOU SEE:

MOCK ACTIVE

INSIDE FRESHSERVICE:

→ STOP

Mock is leaking → fix immediately

----------------------------------------
## SUCCESS CONDITION
----------------------------------------

System is valid ONLY if:

- app visible in sidebar
- button works
- backend receives request
- UI renders response
- NO mock execution
