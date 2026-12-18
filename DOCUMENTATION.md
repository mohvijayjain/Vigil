# Vigil: project guide in simple words

This guide explains the whole project without assuming you know machine learning or DevOps. For the technical version, see [README.md](README.md).

---

## 1. What is Vigil?

Vigil is a system that **looks after a machine learning model by itself**.

The model predicts how long a New York taxi trip will take. Vigil does four jobs around that model:

1. It **uses** the model to answer prediction requests.
2. It **watches** new data to see if the world has changed.
3. It **retrains** the model when the change is big enough.
4. It **explains** what it did, in plain English, through an AI assistant.

Think of a security guard for a model. The guard checks every month, raises an alarm when something looks wrong, calls for a replacement, and tests the replacement before letting it in.

---

## 2. What problem does it solve?

A model learns from old data. The real world keeps changing: new roads, new prices, holidays, airport closures. After a while the new data stops looking like the old data. The model then gives worse answers, and **nobody notices**, because the model never says "I am confused".

This slow change is called **drift**.

Normally a person has to notice the drift, retrain the model by hand, and decide whether the new model is better. Vigil does all three automatically, and keeps a record of every decision.

---

## 3. How it works, step by step

| Step | Name | What happens in simple words |
|---|---|---|
| 1 | **Serve** | Someone sends trip details. The model answers "about 17 minutes". Every answer is saved. |
| 2 | **Monitor** | You upload a new month of taxi data. The system compares it with the data the model learned from. |
| 3 | **Decide** | The comparison gives one number from 0 to 1, called the drift score. The score picks an action. |
| 4 | **Heal** | If the score is very high, a new model is trained. It must pass four tests before it replaces the old one. |
| 5 | **Explain** | Every check and every retraining is saved, so the AI assistant can answer questions about them. |

---

## 4. Words you need to know

| Word | Simple meaning |
|---|---|
| **Model** | A program that learned patterns from past data and now makes predictions. |
| **Prediction** | The model's answer, here the trip time in seconds and minutes. |
| **Feature** | One piece of input, such as trip distance or pickup hour. This model uses 11. |
| **Reference data** | The data the model learned from. New data is compared against it. |
| **Drift** | New data looking different from the reference data. |
| **PSI** | A number that says how different one feature is. Below 0.10 means no real change. |
| **SHAP** | A way to see which features the model relies on most. |
| **Champion** | The model currently in use. |
| **Challenger** | A newly trained model that wants to replace the Champion. |
| **Retraining** | Training a new model on fresh data. |
| **Gate** | A test the Challenger must pass. |
| **RMSE** | The model's typical error, in seconds. Lower is better. |
| **RAG** | An AI assistant that first looks up saved facts, then answers using only those facts. |
| **API** | The door other programs use to talk to this system. |
| **API key** | A secret password that programs must send to use the API. |

---

## 5. The model

- **Job:** predict taxi trip duration.
- **Data:** public New York yellow taxi trip records.
- **Inputs (11 features):** trip distance, pickup hour, day of week, month, weekend or not, rush hour or not, pickup zone, dropoff zone, payment type, vendor and rate code.
- **Type:** LightGBM, a fast and popular model for table data.
- **Quality:** it explains about 86% of the variation in trip time. Its typical error is about 336 seconds.

---

## 6. How drift is measured

Three separate checks look at the new data. Each one answers a different question.

| Check | Question | In simple words |
|---|---|---|
| **Statistical** | Do the inputs look different? | Compares each feature's spread in new data and old data. |
| **SHAP** | Is the model thinking differently? | Checks whether the model now relies on different features. |
| **Prediction** | Are the answers different? | Compares the model's answers on new data and old data. |

Three checks are used because one alone can be fooled. A feature can change without hurting the model, and the model can behave differently even when no single feature looks very different.

### The drift score

The three results are mixed into one score:

```
score = 0.4 × statistical + 0.3 × SHAP + 0.3 × prediction
```

| Score | Action | Meaning |
|---|---|---|
| Below 0.25 | **WAIT** | All good. Do nothing. |
| 0.25 to 0.50 | **MONITOR** | Some change. Keep watching. |
| 0.50 to 0.75 | **ALERT** | Big change. A person should look. |
| 0.75 and above | **RETRAIN** | Too much change. Train a new model. |

### A real example

In **June 2026** the mix of rate codes (standard, airport, special fares) changed.

- Statistical check: 0.5
- SHAP check: 0.5
- Prediction check: 0

Score = 0.4 × 0.5 + 0.3 × 0.5 + 0.3 × 0 = **0.35**, so the action was **MONITOR**.

In July and August the rate codes went back to normal and the score was **0.00 (WAIT)**. The system correctly did not retrain for a change that lasted one month.

---

## 7. Retraining and the four gates

When the action is RETRAIN, a Challenger is trained. A new model is not automatically a better model, so it must pass **all four gates**:

1. **Better overall.** Its error must be at least 1% lower than the Champion's, on test data neither model has seen.
2. **Not just luck.** The improvement must still be there when the test is repeated many times on reshuffled data.
3. **No group left behind.** It must not get more than 10% worse for any important group, such as airport trips.
4. **Still good on recent data.** On the latest month, its error must not be more than 10% higher than its error on the test data.

| Result | What happens |
|---|---|
| All four pass | The Challenger becomes the new Champion. |
| Any one fails | The Challenger is rejected. The Champion keeps working. |

Either way, the result is saved. So far the project's retraining attempts were **rejected**, because the Challenger's error (347.6 s) was higher than the Champion's (326.6 s). That is the system working as designed: it refused a worse model.

---

## 8. The AI assistant

You can ask questions such as:

- "What is the current drift status?"
- "Why was the challenger rejected?"
- "Which dataset was run 13?"

How it answers:

1. Every monitoring run and retraining event is saved as a short text note.
2. When you ask something, the assistant finds the notes closest to your question.
3. It answers using **only** those notes. If nothing relevant is found, it says it does not know.

This keeps the assistant from making things up.

---

## 9. The parts of the system

| Part | What it is | What it does here |
|---|---|---|
| **FastAPI** | A web server written in Python | The API. Handles predictions, monitoring and chat. |
| **PostgreSQL** | A database | Stores monitoring runs, feature scores, retraining events and predictions. |
| **MLflow** | A model library | Stores every model version and marks which one is the Champion. |
| **ChromaDB** | A search database for text | Stores the notes the AI assistant searches. |
| **NVIDIA API** | An outside AI service | Powers the assistant's search and its written answers. |
| **React UI** | The website (`web/`) | The screens you click through. |
| **Streamlit UI** | The older website (`frontend/`) | The first version of the screens. Still works. |
| **Caddy** | A front-door server | Adds HTTPS and passes requests to the API. |
| **Docker** | A way to package programs | Runs every part the same way on any machine. |
| **AWS EC2** | A rented computer in the cloud | Where the backend runs online. |

How a request travels:

```
You (browser) → React UI → Caddy (HTTPS) → FastAPI → PostgreSQL / MLflow / ChromaDB
```

---

## 10. The screens

| Screen | What you see |
|---|---|
| **Home** | What the project is and how it works. |
| **Overview** | The latest drift score, the Champion model, a trend chart and recent runs. |
| **Monitoring → Drift history** | The drift score over time and a table of every run. |
| **Monitoring → Feature drift** | How much each feature has changed. |
| **Monitoring → Run monitoring** | Upload a data file, start a check, and stop it if needed. |
| **Retraining** | Champion versus Challenger, the four gates and the history. |
| **Predictions → Make a prediction** | A form: fill in a trip and get the predicted time. |
| **Predictions → Prediction log** | Every prediction the model has made. |
| **Assistant** | The chat with the AI assistant. |
| **Architecture** | A diagram of the system and a list of every API address. |

### The Stop button

A monitoring check takes several minutes on a large file. You can press **Stop** while it runs. It stops at the next step, and **nothing is saved**. Only one check can run at a time.

---

## 11. How to run it on your laptop

You need Docker Desktop and Node.js installed.

1. Start Docker Desktop.
2. In the project folder, start the backend:

   ```bash
   docker compose up -d
   ```

3. Create the file `web/.env.local` with these two lines (use the `API_KEY` value from the main `.env` file):

   ```
   SENTINEL_API_URL=http://localhost:8000
   SENTINEL_API_KEY=your-key-here
   ```

4. Start the website:

   ```bash
   cd web
   npm install
   npm run dev
   ```

5. Open http://localhost:5173 in your browser.

To run the automated tests (more than 800 of them):

```bash
pytest
```

---

## 12. How it runs online

- The **backend** runs on one AWS EC2 server, at `https://13-238-147-44.sslip.io`.
- The server is **kept stopped** to avoid cost. It is started only for demos and interviews.
- The **React UI** can be hosted in two ways:

| Where | Good | Bad |
|---|---|---|
| On the same EC2 server | Nothing extra to set up | The website is down whenever the server is stopped |
| On Vercel (free hosting) | The website is always online and shows a "backend is asleep" message when the server is stopped | Needs a Vercel account and one setting on the server |

To update the server after a code change, connect with **EC2 Instance Connect** and run:

```bash
cd ~/Sentinel-AI && git pull
```

```bash
export COMPOSE_FILE=docker-compose.yml:deploy/docker-compose.aws.yml
```

```bash
docker compose up -d --build sentinel-api caddy
```

Full steps are in [deploy/README.md](deploy/README.md).

---

## 13. Safety

- The API needs a secret key for everything except the health check.
- The key is never placed in the website's code. The server adds it.
- Only the front door (Caddy) is open to the internet. The database and the model library are not reachable from outside.
- Uploaded files are checked for type, size (300 MB limit) and required columns.
- Error messages shown to users never include secrets or data.
- Secrets live in `.env` files, which are never uploaded to GitHub.

**One open point:** the React UI has no login yet. While the server is running, anyone who opens the website can use it. Login is planned as the next step.

---

## 14. Folder guide

| Folder | What is inside |
|---|---|
| `src/serving/` | The prediction API |
| `src/api/routes/` | The monitoring and chat API addresses |
| `src/ingestion/` | Reading and cleaning raw taxi data |
| `src/monitoring/` | The three drift checks and the scoring |
| `src/training/` | Retraining and the promotion decision |
| `src/evaluation/` | The gates |
| `src/rag/` | The AI assistant |
| `src/database/` | Reading and writing PostgreSQL |
| `web/` | The React website |
| `frontend/` | The Streamlit website |
| `deploy/` | Files for running on AWS |
| `tests/` | The automated tests |

---

## 15. What it does not do (honest limits)

- It is built for **one dataset** (NYC taxi trips). Using it for another company's data needs changes.
- Only **one monitoring check** can run at a time.
- **Stop is not instant.** It waits for the current step to finish.
- The Retraining screen shows only the final decision, not the result of each gate.
- The laptop database and the AWS database are **separate**. Changes in one do not appear in the other.

---

## 16. Common problems and fixes

| Problem | Fix |
|---|---|
| `docker compose` fails on the laptop | Docker Desktop is not running. Start it and wait until it is ready. |
| The website says "Backend offline" | The backend is not running. Start Docker locally, or start the EC2 server. |
| `ssh` to the server times out | Your network blocks SSH. Use **EC2 Instance Connect** in the AWS console instead. |
| A server command fails with "No such file or directory" | You are in the wrong terminal (for example AWS CloudShell). The prompt must start with `ubuntu@ip-`. |
| A pasted command runs twice on one line | The browser terminal pasted it twice. Press Ctrl+C and paste once. |
| The Stop button says the feature is missing | The running API is an old build. Rebuild it: `docker compose up -d --build --no-deps sentinel-api`. |
| The site still shows old content after an update | The build is still running, or the browser cached the page. Wait, then press Ctrl+Shift+R. |
