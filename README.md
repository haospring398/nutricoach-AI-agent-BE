# Nutricoach AI Agent

A Node.js-based nutrition assistant that uses a graph-of-nodes architecture to:
- extract food information from images,
- retrieve nutrition data from CSV datasets,
- save user profiles and goals to JSON files,
- generate diet/exercise plans,
- support long-term memory across sessions.

---

## 📦 Project Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the root directory with your Google API key and Rapid API key:

```env
GOOGLE_API_KEY=your-api-key-here
GEMINI_MODEL=gemini-2.5-flash
RAPIDAPI_KEY=your-api-key-here
```

3. Make sure Node.js is installed and available in your terminal.

---

## 🧠 Architecture Overview

The application is built as a state graph in `src/graph/workflow.ts`.
The main node pipeline is:

1. `vision` (`src/nodes/visionNode.ts`): extracts food labels and text from the image.
2. `retrieve` (`src/nodes/retrieveNode.ts`): finds matching CSV rows from the dataset.
3. `user` (`src/nodes/userNode.ts`): saves or asks for user profile details.
4. `planNode` (node id: `planNode`, implementation: `src/nodes/planNode.ts`): generates a diet/exercise plan and stores it.
5. `answer` (`src/nodes/answerNode.ts`): produces the final Vietnamese answer.

The application state schema is defined in `src/graph/state.ts`.

---

## 🗂 Key Files

- `src/app.ts` — main runner for image + question inference.
- `src/graph/workflow.ts` — constructs the LangGraph node pipeline.
- `src/nodes/visionNode.ts` — image extraction node.
- `src/nodes/retrieveNode.ts` — CSV retrieval node.
- `src/nodes/userNode.ts` — user profile persistence node.
- `src/nodes/planNode.ts` — plan generation node.
- `src/nodes/answerNode.ts` — final answer assembly node.
- `src/services/userStore.ts` — read/write user and plan JSON files.
- `src/services/userMetrics.ts` — BMR/TDEE/macros and goal/activity normalization.
- `src/services/planGenerator.ts` — builds a 7-day diet/exercise plan.
- `src/demo.ts` — sample demo runner.
- `src/testAgent.ts` — script to simulate agent dialogs and persistence.

---

## 💾 User Data Storage

User profiles are stored under `dataset/users/`:
- `dataset/users/<id>.json` — saved user profile.
- `dataset/users/<id>.plan.json` — generated plan.

The saved user payload follows this structure:

```json
{
  "success": true,
  "data": {
    "id": "usr_01HXYZABC123",
    "email": "nguyenvana@gmail.com",
    "fullName": "Nguyễn Văn A",
    "avatarUrl": "https://cdn.nutricoach.vn/avatars/usr_01HXYZABC123.jpg",
    "phone": "+84901234567",
    "role": "USER",
    "tier": "PRO",
    "emailVerified": true,
    "onboardingCompleted": true,
    "metrics": {
      "gender": "MALE",
      "dateOfBirth": "1998-03-15",
      "heightCm": 175,
      "weightKg": 72.5,
      "activityLevel": "MODERATE",
      "goal": "LOSE_WEIGHT",
      "targetWeightKg": 68,
      "bmr": 1693,
      "tdee": 2624,
      "dailyCalorieTarget": 2124,
      "macros": { "proteinG": 159, "carbsG": 212, "fatG": 71 }
    },
    "subscription": {
      "status": "ACTIVE",
      "plan": "PRO_YEARLY",
      "startedAt": "2026-01-10T00:00:00.000Z",
      "expiresAt": "2027-01-10T00:00:00.000Z",
      "autoRenew": false
    },
    "createdAt": "2025-09-20T08:00:00.000Z"
  }
}
```

---

## 🧮 Nutrition Logic

The agent now includes built-in calculation tools in `src/services/userMetrics.ts`.

### BMR (Mifflin-St Jeor)

- Male: `10 × kg + 6.25 × cm − 5 × age + 5`
- Female: `10 × kg + 6.25 × cm − 5 × age − 161`

### TDEE

`TDEE = BMR × activityMultiplier`

Activity multipliers:
- `SEDENTARY = 1.2`
- `LIGHT = 1.375`
- `MODERATE = 1.55`
- `ACTIVE = 1.725`
- `VERY_ACTIVE = 1.9`

### Daily Calorie Target

- `LOSE_WEIGHT = TDEE - 500`
- `GAIN_WEIGHT` or `GAIN_MUSCLE = TDEE + 300`
- `MAINTAIN = TDEE`

### Macros

- Protein: `30% × kcal / 4`
- Carbs: `40% × kcal / 4`
- Fat: `30% × kcal / 9`

---

## 📡 Available Scripts

- `npm run dev -- --image ./path/to/image.jpg` — run the main app with an image.
- `npm run test-save-user` — run a simulated user/demo flow and write JSON files to `dataset/users/`.
- `npm run test-plan` — run the agent exercise planning
- `npm run test-agent` — run the agent dialog simulation script.
- `npm run dev` — run server

---

## 🚀 Example Usage

### Run image-based inference

```bash
npm run test-scan -- --image pho.jpg --question "Tạo kế hoạch dinh dưỡng cho tôi"
```
you can change 'pho.jpg' to any other food image

### Run user saving test script (with predefined plan)

```bash
npm run test-save-user
```

### Run exercise plan test script

```bash
npm run test-plan
```

### Run chatting test script

```bash
npm run test-agent
```

### Run server
```bash
npm run dev
```

If PowerShell blocks npm scripts because of execution policy, use Command Prompt:

```cmd
cd "c:\Users\admin\Documents\Artificial Inteligent\Term 8\EXE201\nutricoach"
npm run test-agent
```

---

## 🧩 How to Contribute

- Add new node behaviors in `src/nodes/`.
- Extend the state graph in `src/graph/workflow.ts`.
- Add new persisted data structures in `src/services/`.
- Keep user profile format consistent with the JSON schema above.
- Update `src/services/userMetrics.ts` if you change calculation formulas.

---

## 📌 Notes for Collaborators

- The user data mechanism is intentionally file-based for easy debugging and persistence.
- `userNode` is responsible for saving user profile state and returning the standard JSON response.
- `planNode` generates or extracts a plan and saves it separately.
- `answerNode` assembles the final Vietnamese response from extraction/retrieval output.
- The full graph is controlled in `src/graph/workflow.ts`.
- Recommend using the graph for easier implemention for future update
